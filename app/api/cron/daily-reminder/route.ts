import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import twilio from "twilio";

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

export async function GET(req: NextRequest) {
  // Verify this is called by Vercel Cron
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://consumer-reviews.vercel.app";

  // Get all active reviewers
  const { data: reviewers, error } = await supabaseAdmin
    .from("reviewers")
    .select("id, first_name, phone")
    .eq("status", "active");

  if (error || !reviewers?.length) {
    return NextResponse.json({ sent: 0 });
  }

  let sent = 0;
  let failed = 0;

  for (const reviewer of reviewers) {
    try {
      await client.messages.create({
        body: `Hey ${reviewer.first_name}! 👋 Your daily reviews are ready. Complete 5 reviews and earn $5 today → ${siteUrl}/portal`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: `+1${reviewer.phone}`,
      });
      sent++;
    } catch {
      failed++;
    }
  }

  return NextResponse.json({ sent, failed, total: reviewers.length });
}
