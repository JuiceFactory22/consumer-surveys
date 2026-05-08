"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Step = "zip" | "phone" | "name";

const STEPS: Step[] = ["zip", "phone", "name"];

export default function Home() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("zip");
  const [formData, setFormData] = useState({ zip: "", phone: "", name: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const stepIndex = STEPS.indexOf(step);
  const progress = ((stepIndex + 1) / STEPS.length) * 100;

  function validate() {
    if (step === "zip") {
      if (!/^\d{5}$/.test(formData.zip)) return "Enter a valid 5-digit zip code";
    }
    if (step === "phone") {
      const digits = formData.phone.replace(/\D/g, "");
      if (digits.length !== 10) return "Enter a valid 10-digit phone number";
    }
    if (step === "name") {
      if (formData.name.trim().length < 2) return "Enter your first name";
    }
    return "";
  }

  function formatPhone(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  async function handleNext() {
    const err = validate();
    if (err) { setError(err); return; }
    setError("");

    if (step !== "name") {
      setStep(STEPS[stepIndex + 1]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          zip: formData.zip,
          phone: formData.phone.replace(/\D/g, ""),
          name: formData.name.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      router.push("/thank-you");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Hero */}
      <div className="bg-green-600 text-white px-6 pt-12 pb-16 text-center">
        <div className="text-5xl font-bold mb-3">💵</div>
        <h1 className="text-4xl font-bold leading-tight mb-3">
          Get Paid to Share Your Opinion
        </h1>
        <p className="text-green-100 text-xl">
          Complete 5 quick reviews a day.<br />Earn <strong className="text-white">$5 every single day.</strong>
        </p>
      </div>

      {/* How it works */}
      <div className="px-6 py-8 bg-gray-50 border-b border-gray-200">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-5 text-center">
          How It Works
        </h2>
        <div className="flex flex-col gap-5 max-w-sm mx-auto">
          {[
            { icon: "✍️", title: "Sign Up Free", desc: "Takes less than 60 seconds" },
            { icon: "📱", title: "Get Your Daily Links", desc: "We send you 5 local businesses to review" },
            { icon: "⭐", title: "Post Your Reviews", desc: "Share your honest opinion online" },
            { icon: "💰", title: "Get Paid $5", desc: "Upload your screenshots, we pay you" },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-4">
              <div className="text-2xl w-10 shrink-0 text-center">{item.icon}</div>
              <div>
                <div className="font-semibold text-gray-900">{item.title}</div>
                <div className="text-gray-500 text-sm">{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sign-up form */}
      <div className="flex-1 px-6 py-8">
        <div className="max-w-sm mx-auto">
          {/* Progress */}
          <div className="mb-6">
            <div className="flex justify-between text-xs text-gray-400 mb-2">
              <span>Step {stepIndex + 1} of {STEPS.length}</span>
              <span>{Math.round(progress)}% complete</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {step === "zip" && (
            <div className="flex flex-col gap-4">
              <h2 className="text-3xl font-bold text-gray-900">What&apos;s your zip code?</h2>
              <p className="text-gray-500 text-lg">We&apos;ll match you with businesses near you.</p>
              <input
                type="number"
                inputMode="numeric"
                placeholder="90210"
                value={formData.zip}
                onChange={(e) => setFormData({ ...formData, zip: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && handleNext()}
                className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-2xl font-semibold tracking-widest focus:outline-none focus:border-green-500"
                maxLength={5}
                autoFocus
              />
            </div>
          )}

          {step === "phone" && (
            <div className="flex flex-col gap-4">
              <h2 className="text-3xl font-bold text-gray-900">What&apos;s your phone number?</h2>
              <p className="text-gray-500 text-lg">We&apos;ll text you your daily review links.</p>
              <input
                type="tel"
                inputMode="tel"
                placeholder="(555) 000-0000"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: formatPhone(e.target.value) })}
                onKeyDown={(e) => e.key === "Enter" && handleNext()}
                className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-2xl font-semibold tracking-wide focus:outline-none focus:border-green-500"
                autoFocus
              />
            </div>
          )}

          {step === "name" && (
            <div className="flex flex-col gap-4">
              <h2 className="text-3xl font-bold text-gray-900">What&apos;s your first name?</h2>
              <p className="text-gray-500 text-lg">So we know what to call you.</p>
              <input
                type="text"
                inputMode="text"
                placeholder="Jane"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && handleNext()}
                className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-2xl font-semibold focus:outline-none focus:border-green-500"
                autoFocus
              />
            </div>
          )}

          {error && (
            <p className="text-red-500 text-sm mt-2">{error}</p>
          )}

          <button
            onClick={handleNext}
            disabled={loading}
            className="w-full mt-6 bg-green-600 hover:bg-green-700 active:scale-95 disabled:opacity-60 text-white text-xl font-bold py-5 rounded-2xl transition-all"
          >
            {loading ? "Signing you up…" : step === "name" ? "Get Started →" : "Next →"}
          </button>

          {stepIndex > 0 && (
            <button
              onClick={() => { setError(""); setStep(STEPS[stepIndex - 1]); }}
              className="w-full mt-3 text-gray-400 text-sm py-2"
            >
              ← Back
            </button>
          )}

          <p className="text-center text-xs text-gray-400 mt-6">
            No spam. We only text you your daily review links.
          </p>
        </div>
      </div>
    </div>
  );
}
