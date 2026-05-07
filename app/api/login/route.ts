import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { phone } = await req.json();

  if (!phone) {
    return NextResponse.json({ error: "Phone number required" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("reviewers")
    .select("id, first_name, phone")
    .eq("phone", phone)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Phone number not found. Are you signed up?" }, { status: 404 });
  }

  return NextResponse.json({ reviewer: { id: data.id, name: data.first_name, phone: data.phone } });
}
