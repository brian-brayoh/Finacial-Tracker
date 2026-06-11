"use client";

import { useEffect, useState } from "react";
import { createClient, EXPENSE_CATEGORIES, fmt, MONTHS, type Expense } from "@/lib/supabase";

const COLORS: Record<string, string> = {
  Rent:      "#D85A30",
  Food:      "#1D9E75",
  Transport: "#185FA5",
  Parents:   "#8B5CF6",
  Utilities: "#F59E0B",
  Personal:  "#EC4899",
};

type CategoryStat = {
  category: string;
  amount: number;
  percent: number;
  color: string;
};

function DonutChart({ data, total }: { data: CategoryStat[]; total: number }) {
  const size = 200;
  const cx = 100;
  const cy = 100;
  const r = 70;
  const innerR = 44;
  const circumference = 2 * Math.PI * r;

  let cumulative = 0;
  const slices = data.map((d) => {
    const dash = (d.percent / 100) * circumference;
    const gap = circumference - dash;
    const offset = circumference - cumulative * circumference / 100;
    cumulative += d.percent;
    return { ...d, dash, gap, offset };
  });

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {slices.map((s, i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={s.color}
            strokeWidth={26}
            strokeDasharray={`${s.dash} ${s.gap}`}
            strokeDashoffset={s.offset}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{ transition: "stroke-dasharray 0.4s" }}
          />
        ))}
        {/* Inner hole */}
        <circle cx={cx} cy={cy} r={innerR} fill="var(--color-background-primary)" />
        <text x={cx} y={cy - 8} textAnchor="middle" fontSize="11" fill="var(--color-text-secondary)" fontFamily="var(--font-sans)">
          Total
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" fontSize="13" fontWeight="500" fill="var(--color-text-primary)" fontFamily="var(--font-sans)">
          {(total / 1000).toFixed(0)}k
        </text>
      </svg>
    </div>
  );
}

export default function ChartsPage() {
  const supabase = createClient();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [availableMonths, setAvailableMonths] = useState<string[]>([]);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("expenses")
        .select("*")
        .eq("user_id", user.id)
        .order("date", { ascending: false });

      const all = data ?? [];
      setExpenses(all);
      const months = Array.from(new Set(all.map((e) => e.date.slice(0, 7)))).sort().reverse();
      setAvailableMonths(months);
      if (months.length > 0) setSelectedMonth(months[0]);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = selectedMonth === "all"
    ? expenses
    : expenses.filter((e) => e.date.slice(0, 7) === selectedMonth);

  const total = filtered.reduce((s, e) => s + e.amount, 0);

  const categoryStats: CategoryStat[] = EXPENSE_CATEGORIES.map((cat) => {
    const amount = filtered.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0);
    const percent = total > 0 ? Math.round((amount / total) * 100) : 0;
    return { category: cat, amount, percent, color: COLORS[cat] };
  }).filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount);

  const maxAmount = Math.max(...categoryStats.map((c) => c.amount), 1);

  // Monthly trend per category
  const trendMonths = availableMonths.slice(0, 6).reverse();

  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-3.5">
        <h1 className="text-sm font-semibold text-gray-900">Charts</h1>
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

      {loading ? (
        <div className="flex items-center justify-center p-16 text-sm text-gray-400">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="flex items-center justify-center p-16 text-sm text-gray-400">
          No expense data for this period.
        </div>
      ) : (
        <div className="p-6 space-y-5">

          {/* Donut + legend */}
          <div className="card flex flex-col sm:flex-row items-center gap-6">
            <DonutChart data={categoryStats} total={total} />
            <div className="flex-1 space-y-2.5 w-full">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-3">Breakdown</p>
              {categoryStats.map((c) => (
                <div key={c.category}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm flex-shrink-0" style={{ background: c.color }} />
                      <span className="text-sm text-gray-700">{c.category}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-400">{c.percent}%</span>
                      <span className="text-sm font-medium text-gray-900 w-24 text-right">{fmt(c.amount)}</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-gray-100">
                    <div
                      className="h-1.5 rounded-full transition-all"
                      style={{ width: `${Math.round((c.amount / maxAmount) * 100)}%`, background: c.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Horizontal bar chart */}
          <div className="card">
            <h2 className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-4">Spending by category</h2>
            <div className="space-y-3">
              {categoryStats.map((c) => (
                <div key={c.category} className="flex items-center gap-3">
                  <span className="w-20 text-xs text-gray-500 text-right flex-shrink-0">{c.category}</span>
                  <div className="flex-1 h-7 bg-gray-50 rounded-md overflow-hidden">
                    <div
                      className="h-full rounded-md flex items-center px-2 transition-all"
                      style={{
                        width: `${Math.max(Math.round((c.amount / maxAmount) * 100), 8)}%`,
                        background: c.color + "22",
                        borderLeft: `3px solid ${c.color}`,
                      }}
                    >
                      <span className="text-xs font-medium" style={{ color: c.color }}>{fmt(c.amount)}</span>
                    </div>
                  </div>
                  <span className="w-8 text-xs text-gray-400 flex-shrink-0">{c.percent}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly trend */}
          {trendMonths.length > 1 && (
            <div className="card">
              <h2 className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-4">Monthly trend by category</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      <th className="text-left pb-2 text-gray-400 font-medium">Category</th>
                      {trendMonths.map((m) => {
                        const [, mo] = m.split("-");
                        return <th key={m} className="text-right pb-2 text-gray-400 font-medium px-2">{MONTHS[parseInt(mo) - 1]}</th>;
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {EXPENSE_CATEGORIES.map((cat) => {
                      const row = trendMonths.map((m) =>
                        expenses.filter((e) => e.category === cat && e.date.slice(0, 7) === m).reduce((s, e) => s + e.amount, 0)
                      );
                      if (row.every((v) => v === 0)) return null;
                      return (
                        <tr key={cat}>
                          <td className="py-2 flex items-center gap-2">
                            <span className="inline-block h-2 w-2 rounded-sm" style={{ background: COLORS[cat] }} />
                            {cat}
                          </td>
                          {row.map((v, i) => (
                            <td key={i} className="py-2 text-right px-2 text-gray-700">
                              {v > 0 ? fmt(v) : <span className="text-gray-300">—</span>}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
