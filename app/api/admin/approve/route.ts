import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { isAdmin } from "@/lib/adminAuth";

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { submissionId, reviewerPhone, reviewerEmail } = await req.json();
  if (!submissionId) return NextResponse.json({ error: "Missing submissionId" }, { status: 400 });

  // Trigger Tremendous payout
  const paymentRes = await fetch("https://testflight.tremendous.com/api/v2/orders", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.TREMENDOUS_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      payment: { funding_source_id: process.env.TREMENDOUS_FUNDING_SOURCE_ID },
      rewards: [{
        value: { denomination: 5, currency_code: "USD" },
        delivery: {
          method: reviewerEmail ? "EMAIL" : "PHONE",
          ...(reviewerEmail ? { to: { email: reviewerEmail } } : { to: { phone_number: reviewerPhone } }),
        },
        products: ["PAYPAL", "VENMO", "VISA_REWARD", "ACH_BANK_TRANSFER"],
      }],
    }),
  });

  if (!paymentRes.ok) {
    const err = await paymentRes.text();
    return NextResponse.json({ error: `Tremendous error: ${err}` }, { status: 500 });
  }

  const paymentData = await paymentRes.json();
  const tremendousId = paymentData?.order?.id;

  const { error } = await supabaseAdmin
    .from("submissions")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      tremendous_payment_id: tremendousId,
    })
    .eq("id", submissionId);

  if (error) return NextResponse.json({ error: "Payment sent but DB update failed" }, { status: 500 });

  // Update reviewer status
  await supabaseAdmin
    .from("reviewers")
    .update({ status: "paid" })
    .eq("id", (await supabaseAdmin.from("submissions").select("reviewer_id").eq("id", submissionId).single()).data?.reviewer_id);

  return NextResponse.json({ ok: true, tremendousId });
}
