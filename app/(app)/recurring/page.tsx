"use client";

import { useEffect, useState } from "react";
import {
  createClient,
  EXPENSE_CATEGORIES,
  INCOME_SOURCES,
  fmt,
  MONTHS,
  nextDateAfter,
  type Recurring,
} from "@/lib/supabase";

const FREQ_LABELS = { weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" };
const FREQ_COLORS = {
  weekly:  { bg: "#E6F1FB", text: "#185FA5" },
  monthly: { bg: "#E1F5EE", text: "#0F6E56" },
  yearly:  { bg: "#FAEEDA", text: "#854F0B" },
};

function formatDate(d: string) {
  const [y, m, day] = d.split("-");
  return `${MONTHS[parseInt(m) - 1]} ${parseInt(day)}, ${y}`;
}

function daysUntil(dateStr: string) {
  const today = new Date(); today.setHours(0,0,0,0);
  const target = new Date(dateStr); target.setHours(0,0,0,0);
  return Math.round((target.getTime() - today.getTime()) / (1000*60*60*24));
}

type FormState = {
  type: "income" | "expense";
  amount: string;
  category: string;
  source: string;
  note: string;
  frequency: "weekly" | "monthly" | "yearly";
  next_date: string;
};

const defaultForm = (): FormState => ({
  type: "expense", amount: "", category: "Rent", source: "Salary",
  note: "", frequency: "monthly", next_date: new Date().toISOString().split("T")[0],
});

export default function RecurringPage() {
  const supabase = createClient();
  const [items, setItems] = useState<Recurring[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(defaultForm());
  const [saving, setSaving] = useState(false);
  const [logging, setLogging] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState("");

  function set(k: keyof FormState, v: string) { setForm((f) => ({ ...f, [k]: v })); }

  useEffect(() => { load(); }, []);

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("recurring").select("*").eq("user_id", user.id).order("next_date", { ascending: true });
    setItems(data ?? []);
    setLoading(false);
  }

  async function saveRecurring() {
    if (!form.amount || Number(form.amount) <= 0) return;
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const payload = {
      user_id: user.id, type: form.type, amount: Number(form.amount),
      category: form.type === "expense" ? form.category : null,
      source: form.type === "income" ? form.source : null,
      note: form.note || null, frequency: form.frequency,
      next_date: form.next_date, active: true,
    };
    const { data } = await supabase.from("recurring").insert(payload).select().single();
    if (data) setItems((prev) => [...prev, data].sort((a, b) => a.next_date.localeCompare(b.next_date)));
    setForm(defaultForm()); setShowForm(false); setSaving(false);
  }

  async function toggleActive(item: Recurring) {
    await supabase.from("recurring").update({ active: !item.active }).eq("id", item.id);
    setItems((prev) => prev.map((r) => r.id === item.id ? { ...r, active: !r.active } : r));
  }

  async function deleteRecurring(id: string) {
    await supabase.from("recurring").delete().eq("id", id);
    setItems((prev) => prev.filter((r) => r.id !== id));
  }

  async function logNow(item: Recurring) {
    setLogging(item.id);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const today = new Date().toISOString().split("T")[0];
    const table = item.type === "income" ? "income" : "expenses";
    const payload = item.type === "income"
      ? { user_id: user.id, amount: item.amount, source: item.source, date: today }
      : { user_id: user.id, amount: item.amount, category: item.category, note: item.note, date: today };
    await supabase.from(table).insert(payload);
    const newNextDate = nextDateAfter(today, item.frequency);
    await supabase.from("recurring").update({ next_date: newNextDate }).eq("id", item.id);
    setItems((prev) => prev.map((r) => r.id === item.id ? { ...r, next_date: newNextDate } : r));
    setLogging(null);
    setSuccessMsg(`${item.type === "income" ? "Income" : "Expense"} of ${fmt(item.amount)} logged!`);
    setTimeout(() => setSuccessMsg(""), 3000);
  }

  const active = items.filter((r) => r.active);
  const paused = items.filter((r) => !r.active);
  const dueSoon = active.filter((r) => daysUntil(r.next_date) <= 7);

  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-3.5">
        <h1 className="text-sm font-semibold text-gray-900">Recurring</h1>
        <button onClick={() => { setShowForm((v) => !v); setForm(defaultForm()); }} className="btn-primary text-xs py-1.5 px-3">
          {showForm ? "Cancel" : "+ Add recurring"}
        </button>
      </div>

      <div className="p-6 space-y-5">

        {successMsg && (
          <div className="rounded-lg bg-brand-50 px-4 py-2.5 text-sm text-brand-600 font-medium">✓ {successMsg}</div>
        )}

        {showForm && (
          <div className="card">
            <h2 className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-4">New recurring transaction</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 flex gap-2">
                {(["expense", "income"] as const).map((t) => (
                  <button key={t} onClick={() => set("type", t)}
                    className={`flex-1 rounded-lg py-2 text-sm font-medium border transition ${
                      form.type === t
                        ? t === "income" ? "bg-brand-50 border-brand-500 text-brand-600" : "bg-danger-50 border-danger-500 text-danger-600"
                        : "border-gray-200 text-gray-500 hover:bg-gray-50"
                    }`}>
                    {t === "income" ? "↓ Income" : "↑ Expense"}
                  </button>
                ))}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-400">Amount (KES)</label>
                <input type="number" min="1" placeholder="e.g. 15000" value={form.amount}
                  onChange={(e) => set("amount", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand-500" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-400">
                  {form.type === "expense" ? "Category" : "Source"}
                </label>
                {form.type === "expense" ? (
                  <select value={form.category} onChange={(e) => set("category", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand-500">
                    {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                ) : (
                  <select value={form.source} onChange={(e) => set("source", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand-500">
                    {INCOME_SOURCES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-400">Frequency</label>
                <select value={form.frequency} onChange={(e) => set("frequency", e.target.value as "weekly"|"monthly"|"yearly")}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand-500">
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-400">First date</label>
                <input type="date" value={form.next_date} onChange={(e) => set("next_date", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand-500" />
              </div>
              <div className="col-span-2">
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-gray-400">Note (optional)</label>
                <input type="text" placeholder="e.g. Monthly rent payment" value={form.note}
                  onChange={(e) => set("note", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-brand-500" />
              </div>
            </div>
            <div className="mt-4">
              <button onClick={saveRecurring} disabled={saving}
                className={`${form.type === "income" ? "btn-primary" : "btn-danger"} text-sm`}>
                {saving ? "Saving…" : "Save recurring"}
              </button>
            </div>
          </div>
        )}

        {dueSoon.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-amber-700 mb-3">Due within 7 days</p>
            <div className="space-y-2">
              {dueSoon.map((r) => {
                const days = daysUntil(r.next_date);
                return (
                  <div key={r.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <span className={r.type === "income" ? "text-brand-500 font-medium" : "text-danger-500 font-medium"}>
                        {r.type === "income" ? "+" : "-"}{fmt(r.amount)}
                      </span>
                      <span className="text-gray-600">{r.type === "income" ? r.source : r.category}</span>
                      <span className="text-xs text-amber-700 font-medium">
                        {days === 0 ? "today" : days < 0 ? `${Math.abs(days)}d overdue` : `in ${days}d`}
                      </span>
                    </div>
                    <button onClick={() => logNow(r)} disabled={logging === r.id}
                      className="text-xs font-medium text-brand-500 hover:underline disabled:opacity-60">
                      {logging === r.id ? "Logging…" : "Log now →"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-sm text-gray-400 text-center py-8">Loading…</div>
        ) : active.length === 0 && !showForm ? (
          <div className="card text-center py-10">
            <p className="text-sm text-gray-400 mb-1">No recurring transactions yet.</p>
            <p className="text-xs text-gray-400">Add salary, rent, subscriptions — anything that repeats.</p>
          </div>
        ) : active.length > 0 ? (
          <div className="card overflow-hidden p-0">
            <div className="px-4 py-3 border-b border-gray-100">
              <span className="text-xs font-medium uppercase tracking-wide text-gray-400">Active ({active.length})</span>
            </div>
            <div className="divide-y divide-gray-50">
              {active.map((r) => {
                const days = daysUntil(r.next_date);
                const fc = FREQ_COLORS[r.frequency];
                return (
                  <div key={r.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={`text-sm font-medium ${r.type === "income" ? "text-brand-500" : "text-danger-500"}`}>
                          {r.type === "income" ? "+" : "-"}{fmt(r.amount)}
                        </span>
                        <span className="text-sm text-gray-700">{r.type === "income" ? r.source : r.category}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: fc.bg, color: fc.text }}>
                          {FREQ_LABELS[r.frequency]}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        {r.note && <span>{r.note}</span>}
                        <span>Next: {formatDate(r.next_date)}</span>
                        {days <= 3 && (
                          <span className="text-amber-600 font-medium">
                            {days === 0 ? "today!" : days < 0 ? `${Math.abs(days)}d overdue` : `in ${days}d`}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <button onClick={() => logNow(r)} disabled={logging === r.id}
                        className="text-xs font-medium text-brand-500 hover:underline disabled:opacity-60">
                        {logging === r.id ? "…" : "Log"}
                      </button>
                      <button onClick={() => toggleActive(r)} className="text-xs text-gray-400 hover:text-gray-600">Pause</button>
                      <button onClick={() => deleteRecurring(r.id)} className="text-xs text-gray-400 hover:text-danger-500">Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {paused.length > 0 && (
          <div className="card overflow-hidden p-0">
            <div className="px-4 py-3 border-b border-gray-100">
              <span className="text-xs font-medium uppercase tracking-wide text-gray-400">Paused ({paused.length})</span>
            </div>
            <div className="divide-y divide-gray-50">
              {paused.map((r) => (
                <div key={r.id} className="flex items-center gap-3 px-4 py-3 opacity-50 hover:opacity-70">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-gray-500">{fmt(r.amount)}</span>
                      <span className="text-gray-500">{r.type === "income" ? r.source : r.category}</span>
                      <span className="text-xs text-gray-400">{FREQ_LABELS[r.frequency]}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => toggleActive(r)} className="text-xs text-brand-500 hover:underline">Resume</button>
                    <button onClick={() => deleteRecurring(r.id)} className="text-xs text-gray-400 hover:text-danger-500">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
