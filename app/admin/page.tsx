"use client";

import { useState, useEffect, useCallback } from "react";

type Tab = "overview" | "submissions" | "reviewers" | "links" | "payments";

type Stats = { totalReviewers: number; pendingSubmissions: number; approvedToday: number; totalPaid: number };
type Submission = { id: string; reviewer_name: string; reviewer_phone: string; screenshot_urls: string[]; status: string; created_at: string; reviewer_email?: string };
type Reviewer = { id: string; first_name: string; phone: string; zip_code: string; status: string; created_at: string; total_earned: number };
type Link = { id: string; business_name: string; url: string; active: boolean };
type Payment = { id: string; reviewer_name: string; amount: number; status: string; paid_at: string; tremendous_payment_id: string };

export default function Admin() {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [reviewers, setReviewers] = useState<Reviewer[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [newLink, setNewLink] = useState({ business_name: "", url: "", zip_code: "" });
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedScreenshots, setSelectedScreenshots] = useState<string[] | null>(null);

  const headers = { "x-admin-password": password };

  const loadStats = useCallback(async () => {
    const res = await fetch("/api/admin/stats", { headers });
    if (res.ok) setStats(await res.json());
  }, [password]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadSubmissions = useCallback(async () => {
    const res = await fetch("/api/admin/submissions", { headers });
    if (res.ok) setSubmissions(await res.json());
  }, [password]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadReviewers = useCallback(async () => {
    const res = await fetch("/api/admin/reviewers", { headers });
    if (res.ok) setReviewers(await res.json());
  }, [password]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadLinks = useCallback(async () => {
    const res = await fetch("/api/admin/links", { headers });
    if (res.ok) setLinks(await res.json());
  }, [password]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadPayments = useCallback(async () => {
    const res = await fetch("/api/admin/payments", { headers });
    if (res.ok) setPayments(await res.json());
  }, [password]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!authed) return;
    loadStats();
    if (tab === "submissions") loadSubmissions();
    if (tab === "reviewers") loadReviewers();
    if (tab === "links") loadLinks();
    if (tab === "payments") loadPayments();
  }, [authed, tab, loadStats, loadSubmissions, loadReviewers, loadLinks, loadPayments]);

  async function handleAuth() {
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) { setAuthed(true); setAuthError(""); }
    else setAuthError("Incorrect password");
  }

  async function handleApprove(submissionId: string, reviewerPhone: string, reviewerEmail?: string) {
    setActionLoading(submissionId);
    try {
      const res = await fetch("/api/admin/approve", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId, reviewerPhone, reviewerEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await loadSubmissions();
      await loadStats();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to approve");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject(submissionId: string) {
    setActionLoading(submissionId);
    try {
      const res = await fetch("/api/admin/reject", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId }),
      });
      if (!res.ok) throw new Error("Failed to reject");
      await loadSubmissions();
    } finally {
      setActionLoading(null);
    }
  }

  async function handleAddLink() {
    if (!newLink.business_name || !newLink.url) return;
    const res = await fetch("/api/admin/links", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(newLink),
    });
    if (res.ok) { setNewLink({ business_name: "", url: "", zip_code: "" }); await loadLinks(); }
  }

  async function handleToggleLink(id: string, active: boolean) {
    await fetch("/api/admin/links", {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ id, active: !active }),
    });
    await loadLinks();
  }

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 w-full max-w-sm">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Admin Login</h1>
          <p className="text-gray-500 text-sm mb-6">Consumer Reviews dashboard</p>
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAuth()}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:border-green-500 mb-3"
            autoFocus
          />
          {authError && <p className="text-red-500 text-sm mb-3">{authError}</p>}
          <button onClick={handleAuth} className="w-full bg-green-600 text-white font-semibold py-3 rounded-xl hover:bg-green-700 transition-colors">
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "submissions", label: "Submissions" },
    { key: "reviewers", label: "Reviewers" },
    { key: "links", label: "Links" },
    { key: "payments", label: "Payments" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Screenshot lightbox */}
      {selectedScreenshots && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4 gap-4 overflow-y-auto"
          onClick={() => setSelectedScreenshots(null)}
        >
          {selectedScreenshots.map((url, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={url} alt={`Screenshot ${i + 1}`} className="max-w-lg w-full rounded-xl" onClick={(e) => e.stopPropagation()} />
          ))}
          <button className="text-white text-sm underline mt-2" onClick={() => setSelectedScreenshots(null)}>Close</button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">Consumer Reviews Admin</h1>
        <span className="text-xs text-gray-400">Admin</span>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 px-6 overflow-x-auto">
        <div className="flex gap-0 min-w-max">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === key ? "border-green-600 text-green-600" : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 max-w-5xl mx-auto">
        {/* Overview */}
        {tab === "overview" && stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Reviewers", value: stats.totalReviewers, color: "blue" },
              { label: "Pending Review", value: stats.pendingSubmissions, color: "amber" },
              { label: "Approved Today", value: stats.approvedToday, color: "green" },
              { label: "Total Paid Out", value: `$${stats.totalPaid}`, color: "purple" },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl border border-gray-200 p-5">
                <div className="text-3xl font-bold text-gray-900">{s.value}</div>
                <div className="text-sm text-gray-500 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Submissions */}
        {tab === "submissions" && (
          <div className="flex flex-col gap-4">
            <h2 className="font-semibold text-gray-900">Pending Submissions</h2>
            {submissions.filter(s => s.status === "pending").length === 0 && (
              <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-400">No pending submissions</div>
            )}
            {submissions.filter(s => s.status === "pending").map((sub) => (
              <div key={sub.id} className="bg-white rounded-2xl border border-gray-200 p-5">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <div className="font-semibold text-gray-900">{sub.reviewer_name}</div>
                    <div className="text-sm text-gray-500">{sub.reviewer_phone}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{new Date(sub.created_at).toLocaleString()}</div>
                  </div>
                  <span className="text-xs bg-amber-100 text-amber-700 font-medium px-2 py-1 rounded-full shrink-0">Pending</span>
                </div>
                <button
                  onClick={() => setSelectedScreenshots(sub.screenshot_urls)}
                  className="text-sm text-green-600 font-medium mb-4 underline"
                >
                  View {sub.screenshot_urls.length} screenshots
                </button>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleApprove(sub.id, sub.reviewer_phone, sub.reviewer_email)}
                    disabled={actionLoading === sub.id}
                    className="flex-1 bg-green-600 text-white font-semibold py-2.5 rounded-xl hover:bg-green-700 disabled:opacity-50 transition-colors text-sm"
                  >
                    {actionLoading === sub.id ? "Processing…" : "Approve & Pay $5"}
                  </button>
                  <button
                    onClick={() => handleReject(sub.id)}
                    disabled={actionLoading === sub.id}
                    className="flex-1 bg-red-50 text-red-600 font-semibold py-2.5 rounded-xl hover:bg-red-100 disabled:opacity-50 transition-colors text-sm"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Reviewers */}
        {tab === "reviewers" && (
          <div className="flex flex-col gap-3">
            <h2 className="font-semibold text-gray-900">{reviewers.length} Reviewers</h2>
            {reviewers.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-gray-200 px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-gray-900">{r.first_name}</div>
                  <div className="text-sm text-gray-500">{r.phone} · ZIP {r.zip_code}</div>
                  <div className="text-xs text-gray-400 mt-0.5">Joined {new Date(r.created_at).toLocaleDateString()}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-green-600">${r.total_earned}</div>
                  <div className="text-xs text-gray-400">earned</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Links */}
        {tab === "links" && (
          <div className="flex flex-col gap-4">
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h2 className="font-semibold text-gray-900 mb-4">Add Review Link</h2>
              <div className="flex flex-col gap-3">
                <input
                  type="text"
                  placeholder="Business name"
                  value={newLink.business_name}
                  onChange={(e) => setNewLink({ ...newLink, business_name: e.target.value })}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500"
                />
                <input
                  type="url"
                  placeholder="Review URL"
                  value={newLink.url}
                  onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500"
                />
                <input
                  type="text"
                  placeholder="Business zip code (for location matching)"
                  value={newLink.zip_code}
                  onChange={(e) => setNewLink({ ...newLink, zip_code: e.target.value })}
                  className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500"
                />
                <button
                  onClick={handleAddLink}
                  className="bg-green-600 text-white font-semibold py-2.5 rounded-xl hover:bg-green-700 transition-colors text-sm"
                >
                  Add Link
                </button>
              </div>
            </div>

            <h2 className="font-semibold text-gray-900">{links.length} Links in Pool</h2>
            {links.map((link) => (
              <div key={link.id} className="bg-white rounded-2xl border border-gray-200 px-5 py-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900">{link.business_name}</div>
                  <div className="text-xs text-gray-400 truncate mt-0.5">{link.url}</div>
                </div>
                <button
                  onClick={() => handleToggleLink(link.id, link.active)}
                  className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-full transition-colors ${
                    link.active ? "bg-green-100 text-green-700 hover:bg-red-100 hover:text-red-700" : "bg-gray-100 text-gray-500 hover:bg-green-100 hover:text-green-700"
                  }`}
                >
                  {link.active ? "Active" : "Inactive"}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Payments */}
        {tab === "payments" && (
          <div className="flex flex-col gap-3">
            <h2 className="font-semibold text-gray-900">Payment History</h2>
            {payments.map((p) => (
              <div key={p.id} className="bg-white rounded-2xl border border-gray-200 px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-gray-900">{p.reviewer_name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{new Date(p.paid_at).toLocaleString()}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-green-600">${p.amount}</div>
                  <div className={`text-xs mt-0.5 ${p.status === "paid" ? "text-green-500" : "text-amber-500"}`}>{p.status}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
