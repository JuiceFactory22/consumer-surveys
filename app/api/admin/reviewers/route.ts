import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdmin } from "@/lib/adminAuth";

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: reviewers, error } = await supabaseAdmin
    .from("reviewers")
    .select("id, first_name, phone, zip_code, status, created_at")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: "Failed to load" }, { status: 500 });

  // Get paid submission counts per reviewer
  const { data: paidSubs } = await supabaseAdmin
    .from("submissions")
    .select("reviewer_id")
    .eq("status", "paid");

  const paidByReviewer: Record<string, number> = {};
  for (const s of paidSubs || []) {
    paidByReviewer[s.reviewer_id] = (paidByReviewer[s.reviewer_id] || 0) + 5;
  }

  const formatted = (reviewers || []).map((r) => ({
    ...r,
    total_earned: paidByReviewer[r.id] || 0,
  }));

  return NextResponse.json(formatted);
}
