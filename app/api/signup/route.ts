import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { geocodeZip } from "@/lib/geocode";

export async function POST(req: NextRequest) {
  const { zip, phone, name } = await req.json();

  if (!zip || !phone || !name) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // Check for duplicate phone
  const { data: existing } = await supabaseAdmin
    .from("reviewers")
    .select("id")
    .eq("phone", phone)
    .single();

  if (existing) {
    return NextResponse.json({ error: "This phone number is already registered" }, { status: 409 });
  }

  const coords = await geocodeZip(zip);

  const { data, error } = await supabaseAdmin
    .from("reviewers")
    .insert({
      first_name: name,
      phone,
      zip_code: zip,
      status: "active",
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to sign up" }, { status: 500 });
  }

  return NextResponse.json({ id: data.id });
}
