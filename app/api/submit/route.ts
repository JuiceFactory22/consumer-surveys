import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const reviewerId = form.get("reviewerId") as string;
  const files = form.getAll("screenshots") as File[];

  if (!reviewerId || files.length === 0) {
    return NextResponse.json({ error: "Missing data" }, { status: 400 });
  }

  if (files.length !== 5) {
    return NextResponse.json({ error: "Exactly 5 screenshots required" }, { status: 400 });
  }

  // Check daily limit
  const today = new Date().toISOString().split("T")[0];
  const { data: existing } = await supabaseAdmin
    .from("submissions")
    .select("id")
    .eq("reviewer_id", reviewerId)
    .gte("created_at", `${today}T00:00:00`)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ error: "You have already submitted today" }, { status: 409 });
  }

  // Upload screenshots to Supabase Storage
  const urls: string[] = [];
  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${reviewerId}/${today}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from("screenshots")
      .upload(path, buffer, { contentType: file.type });

    if (uploadError) {
      return NextResponse.json({ error: "Failed to upload screenshot" }, { status: 500 });
    }

    const { data: { publicUrl } } = supabaseAdmin.storage.from("screenshots").getPublicUrl(path);
    urls.push(publicUrl);
  }

  // Save submission record
  const { data, error } = await supabaseAdmin
    .from("submissions")
    .insert({
      reviewer_id: reviewerId,
      screenshot_urls: urls,
      screenshot_count: urls.length,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to save submission" }, { status: 500 });
  }

  return NextResponse.json({ id: data.id });
}
