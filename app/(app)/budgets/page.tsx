"use client";

import { useEffect, useState } from "react";
import {
  createClient,
  EXPENSE_CATEGORIES,
  fmt,
  MONTHS,
  type Budget,
  type BudgetStatus,
  calcBudgetStatuses,
  type Expense,
} from "@/lib/supabase";

const CATEGORY_ICONS: Record<string, string> = {
  Rent: "🏠", Food: "🛒", Transport: "🚌",
  Parents: "👨‍👩‍👧", Utilities: "⚡", Personal: "👤",
};

const STATUS_STYLES = {
  safe:    { bar: "#1D9E75", bg: "#E1F5EE", text: "#0F6E56", label: "On track" },
  warning: { bar: "#F59E0B", bg: "#FEF3C7", text: "#92400E", label: "Heads up" },
  over:    { bar: "#D85A30", bg: "#FAECE7", text: "#993C1D", label: "Over budget" },
};

export default function BudgetsPage() {
  const supabase = createClient();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [availableMonths, setAvailableMonths] = useState<string[]>([]);
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [{ data: b }, { data: e }] = await Promise.all([
        supabase.from("budgets").select("*").eq("user_id", user.id),
        supabase.from("expenses").select("*").eq("user_id", user.id),
      ]);

      const allExpenses = e ?? [];
      const months = Array.from(
        new Set(allExpenses.map((ex) => ex.date.slice(0, 7)))
      ).sort().reverse();

      setBudgets(b ?? []);
      setExpenses(allExpenses);
      setAvailableMonths(months);
      setSelectedMonth(months[0] ?? "all");
      setLoading(false);
    }
    load();
  }, []);

  const statuses: BudgetStatus[] = calcBudgetStatuses(budgets, expenses, selectedMonth);
  const alerts = statuses.filter((s) => s.status !== "safe");

  async function saveBudget(category: string) {
    const val = parseFloat(editing[category]);
    if (!val || val <= 0) return;
    setSaving((s) => ({ ...s, [category]: true }));

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const existing = budgets.find((b) => b.category === category);
    if (existing) {
      await supabase.from("budgets").update({ amount: val }).eq("id", existing.id);
      setBudgets((prev) => prev.map((b) => b.category === category ? { ...b, amount: val } : b));
    } else {
      const { data } = await supabase.from("budgets").insert({
        user_id: user.id, category, amount: val,
      }).select().single();
      if (data) setBudgets((prev) => [...prev, data]);
    }

    setEditing((e) => { const n = { ...e }; delete n[category]; return n; });
    setSaving((s) => ({ ...s, [category]: false }));
  }

  async function removeBudget(category: string) {
    const existing = budgets.find((b) => b.category === category);
    if (!existing) return;
    await supabase.from("budgets").delete().eq("id", existing.id);
    setBudgets((prev) => prev.filter((b) => b.category !== category));
  }

  if (loading) {
    return <div className="flex items-center justify-center p-16 text-sm text-gray-400">Loading...</div>;
  }

  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-3.5">
        <h1 className="text-sm font-semibold text-gray-900">Budgets</h1>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 outline-none focus:border-brand-500"
        >
          <option value="all">All months</option>
          {availableMonths.map((m) => {
            const [y, mo] = m.split("-");
            return <option key={m} value={m}>{MONTHS[parseInt(mo) - 1]} {y}</option>;
          })}
        </select>
      </div>

      <div className="p-6 space-y-5">

        {/* Alerts banner */}
        {alerts.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-amber-700 mb-2">
              ⚠ Budget alerts
            </p>
            {alerts.map((a) => {
              const st = STATUS_STYLES[a.status];
              return (
                <div key={a.category} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span>{CATEGORY_ICONS[a.category]}</span>
                    <span style={{ color: st.text }} className="font-medium">{a.category}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: st.bg, color: st.text }}>
                      {st.label}
                    </span>
                  </span>
                  <span style={{ color: st.text }} className="font-medium text-xs">
                    {fmt(a.spent)} / {fmt(a.budget)} ({a.percent}%)
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Budget cards */}
        <div className="card">
          <h2 className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-4">
            Set monthly limits per category
          </h2>
          <div className="space-y-5">
            {EXPENSE_CATEGORIES.map((cat) => {
              const budget = budgets.find((b) => b.category === cat);
              const status = statuses.find((s) => s.category === cat);
              const isEditing = cat in editing;
              const st = status ? STATUS_STYLES[status.status] : null;

              return (
                <div key={cat}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{CATEGORY_ICONS[cat]}</span>
                      <span className="text-sm font-medium text-gray-800">{cat}</span>
                      {status && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: st!.bg, color: st!.text }}>
                          {st!.label}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {budget && !isEditing && (
                        <>
                          <span className="text-xs text-gray-400">
                            {status ? `${fmt(status.spent)} of ` : ""}{fmt(budget.amount)}
                          </span>
                          <button
                            onClick={() => setEditing((e) => ({ ...e, [cat]: String(budget.amount) }))}
                            className="text-xs text-brand-500 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => removeBudget(cat)}
                            className="text-xs text-gray-400 hover:text-danger-500"
                          >
                            Remove
                          </button>
                        </>
                      )}
                      {!budget && !isEditing && (
                        <button
                          onClick={() => setEditing((e) => ({ ...e, [cat]: "" }))}
                          className="text-xs text-brand-500 hover:underline"
                        >
                          + Set limit
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Progress bar */}
                  {budget && status && !isEditing && (
                    <div className="h-2 w-full rounded-full bg-gray-100">
                      <div
                        className="h-2 rounded-full transition-all"
                        style={{
                          width: `${Math.min(status.percent, 100)}%`,
                          background: st!.bar,
                        }}
                      />
                    </div>
                  )}

                  {/* No budget set */}
                  {!budget && !isEditing && (
                    <div className="h-2 w-full rounded-full bg-gray-100" />
                  )}

                  {/* Edit input */}
                  {isEditing && (
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-gray-500">KES</span>
                      <input
                        type="number"
                        min="1"
                        value={editing[cat]}
                        onChange={(ev) => setEditing((e) => ({ ...e, [cat]: ev.target.value }))}
                        placeholder="e.g. 15000"
                        className="w-36 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-sm text-gray-900 outline-none focus:border-brand-500"
                        autoFocus
                        onKeyDown={(ev) => { if (ev.key === "Enter") saveBudget(cat); if (ev.key === "Escape") setEditing((e) => { const n={...e}; delete n[cat]; return n; }); }}
                      />
                      <button
                        onClick={() => saveBudget(cat)}
                        disabled={saving[cat]}
                        className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-60"
                      >
                        {saving[cat] ? "Saving…" : "Save"}
                      </button>
                      <button
                        onClick={() => setEditing((e) => { const n={...e}; delete n[cat]; return n; })}
                        className="text-xs text-gray-400 hover:text-gray-600"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Summary table */}
        {statuses.length > 0 && (
          <div className="card overflow-hidden p-0">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Category</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Budget</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Spent</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Remaining</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Used</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {statuses.map((s) => {
                  const st = STATUS_STYLES[s.status];
                  return (
                    <tr key={s.category} className="hover:bg-gray-50">
                      <td className="px-4 py-3 flex items-center gap-2">
                        <span>{CATEGORY_ICONS[s.category]}</span>
                        <span>{s.category}</span>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">{fmt(s.budget)}</td>
                      <td className="px-4 py-3 text-right" style={{ color: st.text }}>{fmt(s.spent)}</td>
                      <td className="px-4 py-3 text-right" style={{ color: s.remaining < 0 ? "#D85A30" : "#1D9E75" }}>
                        {s.remaining < 0 ? `-${fmt(Math.abs(s.remaining))}` : fmt(s.remaining)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: st.bg, color: st.text }}>
                          {s.percent}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
