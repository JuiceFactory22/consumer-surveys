"use client";

import { useState } from "react";
import PortalDashboard from "./Dashboard";

export default function Portal() {
  const [phone, setPhone] = useState("");
  const [reviewer, setReviewer] = useState<{ id: string; name: string; phone: string } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function formatPhone(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  async function handleLogin() {
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 10) { setError("Enter a valid 10-digit phone number"); return; }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: digits }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Phone number not found");
      setReviewer(data.reviewer);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (reviewer) return <PortalDashboard reviewer={reviewer} />;

  return (
    <div className="min-h-screen flex flex-col justify-center px-6 bg-white">
      <div className="max-w-sm mx-auto w-full">
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">📱</div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome Back</h1>
          <p className="text-gray-500 mt-1">Enter your phone number to access your dashboard</p>
        </div>

        <input
          type="tel"
          inputMode="tel"
          placeholder="(555) 000-0000"
          value={phone}
          onChange={(e) => setPhone(formatPhone(e.target.value))}
          onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-2xl font-semibold tracking-wide focus:outline-none focus:border-green-500"
          autoFocus
        />

        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full mt-4 bg-green-600 hover:bg-green-700 active:scale-95 disabled:opacity-60 text-white text-xl font-bold py-5 rounded-2xl transition-all"
        >
          {loading ? "Looking you up…" : "Access My Dashboard →"}
        </button>

        <p className="text-center text-xs text-gray-400 mt-6">
          Not signed up yet?{" "}
          <a href="/" className="text-green-600 font-medium">Sign up here</a>
        </p>
      </div>
    </div>
  );
}
