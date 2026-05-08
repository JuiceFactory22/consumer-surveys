import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { distanceMiles } from "@/lib/geocode";

export async function GET(req: NextRequest) {
  const reviewerId = req.nextUrl.searchParams.get("reviewerId");
  if (!reviewerId) return NextResponse.json({ error: "Missing reviewerId" }, { status: 400 });

  const today = new Date().toISOString().split("T")[0];

  // Get reviewer location
  const { data: reviewer } = await supabaseAdmin
    .from("reviewers")
    .select("lat, lng")
    .eq("id", reviewerId)
    .single();

  // Get today's submission if any
  const { data: todaySubmission } = await supabaseAdmin
    .from("submissions")
    .select("id, status, created_at, screenshot_count")
    .eq("reviewer_id", reviewerId)
    .gte("created_at", `${today}T00:00:00`)
    .lte("created_at", `${today}T23:59:59`)
    .maybeSingle();

  // Get active review links
  const { data: allLinks } = await supabaseAdmin
    .from("review_links")
    .select("id, url, business_name, lat, lng")
    .eq("active", true);

  const pool = allLinks || [];

  // Filter to links within 500 miles of reviewer (skip filter if no location data)
  const nearby = reviewer?.lat && reviewer?.lng
    ? pool.filter((link) => {
        if (!link.lat || !link.lng) return true; // include links with no location set
        return distanceMiles(reviewer.lat, reviewer.lng, link.lat, link.lng) <= 500;
      })
    : pool;

  // Seeded shuffle — same reviewer gets same 5 links all day, different from other reviewers
  const seed = [...`${reviewerId}${today}`].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const shuffled = [...nearby].sort((a, b) => {
    const ha = Math.sin(seed + a.id.charCodeAt(0)) * 10000;
    const hb = Math.sin(seed + b.id.charCodeAt(0)) * 10000;
    return (ha - Math.floor(ha)) - (hb - Math.floor(hb));
  });
  const links = shuffled.slice(0, 5);

  // Get earnings totals
  const { data: paidSubs } = await supabaseAdmin
    .from("submissions")
    .select("status")
    .eq("reviewer_id", reviewerId);

  const paid = (paidSubs || []).filter((s) => s.status === "paid").length * 5;
  const pending = (paidSubs || []).filter((s) => s.status === "pending" || s.status === "approved").length * 5;

  return NextResponse.json({
    links,
    todaySubmission: todaySubmission || null,
    earnings: { total: paid + pending, paid },
  });
}
