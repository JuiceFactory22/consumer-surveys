import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdmin } from "@/lib/adminAuth";

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { submissionId } = await req.json();
  if (!submissionId) return NextResponse.json({ error: "Missing submissionId" }, { status: 400 });

  const { error } = await supabaseAdmin
    .from("submissions")
    .update({ status: "rejected" })
    .eq("id", submissionId);

  if (error) return NextResponse.json({ error: "Failed to reject" }, { status: 500 });

  return NextResponse.json({ ok: true });
}
