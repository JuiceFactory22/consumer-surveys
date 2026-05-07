import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdmin } from "@/lib/adminAuth";

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabaseAdmin
    .from("submissions")
    .select(`
      id, screenshot_urls, screenshot_count, status, created_at, reviewer_email,
      reviewers ( first_name, phone )
    `)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: "Failed to load" }, { status: 500 });

  const formatted = (data || []).map((s) => ({
    id: s.id,
    screenshot_urls: s.screenshot_urls,
    screenshot_count: s.screenshot_count,
    status: s.status,
    created_at: s.created_at,
    reviewer_email: s.reviewer_email,
    reviewer_name: (s.reviewers as unknown as { first_name: string; phone: string } | null)?.first_name ?? "Unknown",
    reviewer_phone: (s.reviewers as unknown as { first_name: string; phone: string } | null)?.phone ?? "",
  }));

  return NextResponse.json(formatted);
}
