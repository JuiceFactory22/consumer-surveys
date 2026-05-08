import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdmin } from "@/lib/adminAuth";
import { geocodeZip } from "@/lib/geocode";

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabaseAdmin
    .from("review_links")
    .select("id, business_name, url, active")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  return NextResponse.json(data || []);
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { business_name, url, zip_code } = await req.json();
  if (!business_name || !url) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const coords = zip_code ? await geocodeZip(zip_code) : null;

  const { error } = await supabaseAdmin
    .from("review_links")
    .insert({
      business_name,
      url,
      active: true,
      zip_code: zip_code || null,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    });

  if (error) return NextResponse.json({ error: "Failed to add" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, active } = await req.json();
  const { error } = await supabaseAdmin
    .from("review_links")
    .update({ active })
    .eq("id", id);

  if (error) return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
