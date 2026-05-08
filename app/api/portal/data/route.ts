import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const reviewerId = req.nextUrl.searchParams.get("reviewerId");
  if (!reviewerId) return NextResponse.json({ error: "Missing reviewerId" }, { status: 400 });

  const today = new Date().toISOString().split("T")[0];

  // Get today's submission if any
  const { data: todaySubmission } = await supabaseAdmin
    .from("submissions")
    .select("id, status, created_at, screenshot_count")
    .eq("reviewer_id", reviewerId)
    .gte("created_at", `${today}T00:00:00`)
    .lte("created_at", `${today}T23:59:59`)
    .maybeSingle();

  // Get active review links — pick 5 unique ones per reviewer per day using a seeded shuffle
  const { data: allLinks } = await supabaseAdmin
    .from("review_links")
    .select("id, url, business_name")
    .eq("active", true);

  const pool = allLinks || [];
  // Seed based on reviewerId + today so the same reviewer gets the same 5 links all day,
  // but different reviewers get different links
  const seed = [...`${reviewerId}${today}`].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const shuffled = [...pool].sort((a, b) => {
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
