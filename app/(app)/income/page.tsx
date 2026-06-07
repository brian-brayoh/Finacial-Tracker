"use client";

import { useState } from "react";
import { createClient, INCOME_SOURCES } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function IncomePage() {
  const supabase = createClient();
  const router = useRouter();
  const [form, setForm] = useState({
    amount: "",
    source: "Salary",
    date: new Date().toISOString().split("T")[0],
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  function set(k: string, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
    setSuccess(false);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.amount || Number(form.amount) <= 0) {
      setError("Please enter a valid amount.");
      return;
    }
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error: err } = await supabase.from("income").insert({
      user_id: user!.id,
      amount: Number(form.amount),
      source: form.source,
      date: form.date,
    });
    setLoading(false);
    if (err) {
      setError(err.message);
    } else {
      setSuccess(true);
      setForm({ amount: "", source: "Salary", date: new Date().toISOString().split("T")[0] });
      router.refresh();
    }
  }

  return (
    <div>
      <div className="sticky top-0 z-10 border-b border-gray-100 bg-white px-6 py-3.5">
        <h1 className="text-sm font-semibold text-gray-900">Add Income</h1>
      </div>
      <div className="p-6">
        <div className="card max-w-md">
          <h2 className="mb-5 text-sm font-medium text-gray-700">Record a new income entry</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-400">
                Amount (KES)
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 80000"
                value={form.amount}
                onChange={(e) => set("amount", e.target.value)}
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-400">
                Source
              </label>
              <select value={form.source} onChange={(e) => set("source", e.target.value)}>
                {INCOME_SOURCES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-400">
                Date
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
                required
              />
            </div>

            {error && <p className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-600">{error}</p>}
            {success && (
              <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-600">
                ✓ Income recorded successfully!
              </p>
            )}

            <div className="flex gap-3 pt-1">
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? "Saving…" : "Add income"}
              </button>
              <button type="button" className="btn-ghost" onClick={() => router.push("/transactions")}>
                View all
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
