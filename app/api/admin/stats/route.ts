import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdmin } from "@/lib/adminAuth";

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const today = new Date().toISOString().split("T")[0];

  const [reviewersRes, pendingRes, approvedTodayRes, paidRes] = await Promise.all([
    supabaseAdmin.from("reviewers").select("id", { count: "exact", head: true }),
    supabaseAdmin.from("submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabaseAdmin.from("submissions").select("id", { count: "exact", head: true }).eq("status", "paid").gte("paid_at", `${today}T00:00:00`),
    supabaseAdmin.from("submissions").select("id", { count: "exact", head: true }).eq("status", "paid"),
  ]);

  return NextResponse.json({
    totalReviewers: reviewersRes.count ?? 0,
    pendingSubmissions: pendingRes.count ?? 0,
    approvedToday: approvedTodayRes.count ?? 0,
    totalPaid: (paidRes.count ?? 0) * 5,
  });
}
