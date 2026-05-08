"use client";

import { useState, useEffect, useRef } from "react";

type Reviewer = { id: string; name: string; phone: string };
type Link = { id: string; url: string; business_name: string };
type Submission = { id: string; status: string; created_at: string; screenshot_count: number };

export default function PortalDashboard({ reviewer }: { reviewer: Reviewer }) {
  const [links, setLinks] = useState<Link[]>([]);
  const [todaySubmission, setTodaySubmission] = useState<Submission | null>(null);
  const [screenshots, setScreenshots] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [earnings, setEarnings] = useState({ total: 0, paid: 0 });
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/portal/data?reviewerId=${reviewer.id}`)
      .then((r) => r.json())
      .then((data) => {
        setLinks(data.links || []);
        setTodaySubmission(data.todaySubmission || null);
        setEarnings(data.earnings || { total: 0, paid: 0 });
      });
  }, [reviewer.id]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    const valid = files.filter((f) => f.type.startsWith("image/"));
    const combined = [...screenshots, ...valid].slice(0, 5);
    setScreenshots(combined);
    setUploadError("");
  }

  function removeScreenshot(index: number) {
    setScreenshots(screenshots.filter((_, i) => i !== index));
  }

  async function handleSubmit() {
    if (screenshots.length < 5) {
      setUploadError("Please upload all 5 screenshots before submitting.");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      const form = new FormData();
      form.append("reviewerId", reviewer.id);
      screenshots.forEach((f) => form.append("screenshots", f));
      const res = await fetch("/api/submit", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setUploadSuccess(true);
    } catch (e: unknown) {
      setUploadError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const alreadySubmittedToday = todaySubmission !== null;
  const isPaid = todaySubmission?.status === "paid";
  const isPending = todaySubmission?.status === "pending";
  const isApproved = todaySubmission?.status === "approved";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-green-600 text-white px-6 pt-10 pb-6">
        <p className="text-green-200 text-sm">Welcome back,</p>
        <h1 className="text-2xl font-bold">{reviewer.name} 👋</h1>
        <div className="flex gap-4 mt-4">
          <div className="bg-green-700 rounded-xl px-4 py-3 flex-1 text-center">
            <div className="text-xl font-bold">${earnings.paid}</div>
            <div className="text-green-200 text-xs mt-0.5">Total Earned</div>
          </div>
          <div className="bg-green-700 rounded-xl px-4 py-3 flex-1 text-center">
            <div className="text-xl font-bold">${earnings.total - earnings.paid}</div>
            <div className="text-green-200 text-xs mt-0.5">Pending Approval</div>
          </div>
        </div>
      </div>

      <div className="px-6 py-6 flex flex-col gap-6 max-w-sm mx-auto">
        {/* Today's status */}
        {uploadSuccess || alreadySubmittedToday ? (
          <div className={`rounded-2xl p-5 text-center ${isPaid ? "bg-green-50 border border-green-200" : "bg-amber-50 border border-amber-200"}`}>
            {isPaid && (
              <>
                <div className="text-3xl mb-2">💵</div>
                <p className="font-bold text-green-800 text-lg">Today&apos;s $5 is on its way!</p>
                <p className="text-green-600 text-sm mt-1">Payment has been sent. Check back tomorrow.</p>
              </>
            )}
            {(isPending || isApproved || uploadSuccess) && (
              <>
                <div className="text-3xl mb-2">⏳</div>
                <p className="font-bold text-amber-800 text-lg">Screenshots submitted!</p>
                <p className="text-amber-600 text-sm mt-1">Our team is reviewing your submissions. You&apos;ll be paid once approved.</p>
              </>
            )}
          </div>
        ) : (
          <>
            {/* Today's review links */}
            <div>
              <h2 className="font-bold text-gray-900 text-lg mb-3">Today&apos;s Reviews</h2>
              {links.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-5 text-center text-gray-400 text-sm">
                  No links assigned yet. Check back after your morning text!
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {links.map((link, i) => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 bg-white border border-gray-200 rounded-2xl px-5 py-4 active:scale-95 transition-all"
                    >
                      <div className="w-8 h-8 rounded-full bg-green-100 text-green-700 font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-gray-900 truncate">{link.business_name}</div>
                        <div className="text-xs text-green-600 font-medium">Tap to leave your review →</div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Screenshot upload */}
            <div>
              <h2 className="font-bold text-gray-900 text-lg mb-1">Upload Screenshots</h2>
              <p className="text-gray-500 text-sm mb-3">
                After posting all 5 reviews, upload a screenshot of each one to get paid.
              </p>

              <div className="flex flex-col gap-3">
                {screenshots.map((file, i) => (
                  <div key={i} className="flex items-center gap-3 bg-white border border-green-200 rounded-2xl px-4 py-3">
                    <div className="text-green-600 text-xl">✓</div>
                    <span className="flex-1 text-sm text-gray-700 truncate">{file.name}</span>
                    <button
                      onClick={() => removeScreenshot(i)}
                      className="text-gray-300 text-xl leading-none"
                    >
                      ×
                    </button>
                  </div>
                ))}

                {screenshots.length < 5 && (
                  <>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    <button
                      onClick={() => fileRef.current?.click()}
                      className="w-full border-2 border-dashed border-gray-300 rounded-2xl py-5 text-center text-gray-400 font-medium active:border-green-400 transition-colors"
                    >
                      + Add Screenshot ({screenshots.length}/5)
                    </button>
                  </>
                )}
              </div>

              {uploadError && <p className="text-red-500 text-sm mt-2">{uploadError}</p>}

              {screenshots.length > 0 && (
                <button
                  onClick={handleSubmit}
                  disabled={uploading || screenshots.length < 5}
                  className="w-full mt-4 bg-green-600 hover:bg-green-700 active:scale-95 disabled:opacity-50 text-white text-lg font-bold py-5 rounded-2xl transition-all"
                >
                  {uploading
                    ? "Uploading…"
                    : screenshots.length < 5
                    ? `Submit (${screenshots.length}/5 uploaded)`
                    : "Submit for $5 Payment →"}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
