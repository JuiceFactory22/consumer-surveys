import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdmin } from "@/lib/adminAuth";

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabaseAdmin
    .from("submissions")
    .select(`
      id, status, paid_at, tremendous_payment_id,
      reviewers ( first_name )
    `)
    .eq("status", "paid")
    .order("paid_at", { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: "Failed to load" }, { status: 500 });

  const formatted = (data || []).map((p) => ({
    id: p.id,
    reviewer_name: (p.reviewers as unknown as { first_name: string } | null)?.first_name ?? "Unknown",
    amount: 5,
    status: p.status,
    paid_at: p.paid_at,
    tremendous_payment_id: p.tremendous_payment_id,
  }));

  return NextResponse.json(formatted);
}
