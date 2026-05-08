import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { geocodeZip } from "@/lib/geocode";
import twilio from "twilio";

const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

export async function POST(req: NextRequest) {
  const { zip, phone, name } = await req.json();

  if (!zip || !phone || !name) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // Check for duplicate phone
  const { data: existing } = await supabaseAdmin
    .from("reviewers")
    .select("id")
    .eq("phone", phone)
    .single();

  if (existing) {
    return NextResponse.json({ error: "This phone number is already registered" }, { status: 409 });
  }

  const coords = await geocodeZip(zip);

  const { data, error } = await supabaseAdmin
    .from("reviewers")
    .insert({
      first_name: name,
      phone,
      zip_code: zip,
      status: "active",
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to sign up" }, { status: 500 });
  }

  // Send welcome text
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ezsurveys.co";
  try {
    await twilioClient.messages.create({
      body: `Hey ${name}! 👋 Welcome to EZ Surveys. You're all set to start earning $5/day. Each morning we'll remind you to complete your 5 reviews. Visit your dashboard here: ${siteUrl}/portal`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: `+1${phone}`,
    });
  } catch {
    // Don't fail signup if text fails
  }

  return NextResponse.json({ id: data.id });
}
