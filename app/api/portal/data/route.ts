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

  // Get active review links (rotate 5 per day based on day number)
  const { data: allLinks } = await supabaseAdmin
    .from("review_links")
    .select("id, url, business_name")
    .eq("active", true);

  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const pool = allLinks || [];
  const start = (dayOfYear * 5) % Math.max(pool.length, 1);
  const links = pool.length >= 5
    ? [...pool.slice(start, start + 5), ...pool.slice(0, Math.max(0, start + 5 - pool.length))].slice(0, 5)
    : pool;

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
