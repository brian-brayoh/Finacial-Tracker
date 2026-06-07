import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { calcStats, fmt, formatDate, MONTHS, type Transaction } from "@/lib/supabase";
import MonthFilter from "@/components/MonthFilter";

async function getData(month: string | undefined) {
  const supabase = createServerComponentClient({ cookies });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { transactions: [] as Transaction[], months: [] as string[] };

  const [{ data: income }, { data: expenses }] = await Promise.all([
    supabase.from("income").select("*").eq("user_id", user.id).order("date", { ascending: false }),
    supabase.from("expenses").select("*").eq("user_id", user.id).order("date", { ascending: false }),
  ]);

  const all: Transaction[] = [
    ...(income ?? []).map((i) => ({ ...i, type: "income" as const })),
    ...(expenses ?? []).map((e) => ({ ...e, type: "expense" as const })),
  ];

  const monthSet = new Set(all.map((t) => t.date.slice(0, 7)));
  const months = [...monthSet].sort().reverse();

  const filtered = month && month !== "all"
    ? all.filter((t) => t.date.slice(0, 7) === month)
    : all;

  return { transactions: filtered.sort((a, b) => b.date.localeCompare(a.date)), months, all };
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { month?: string };
}) {
  const { transactions, months, all } = await getData(searchParams.month);
  const stats = calcStats(transactions);

  // Build bar chart data for last 6 months
  const allMonths = [...new Set((all ?? []).map((t) => t.date.slice(0, 7)))].sort().slice(-6);
  const barData = allMonths.map((m) => {
    const mtxs = (all ?? []).filter((t) => t.date.slice(0, 7) === m) as Transaction[];
    const s = calcStats(mtxs);
    const [, mo] = m.split("-");
    return { label: MONTHS[parseInt(mo) - 1], ...s };
  });
  const maxVal = Math.max(...barData.map((b) => Math.max(b.income, b.expense)), 1);

  const recent = transactions.slice(0, 6);

  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-3.5">
        <h1 className="text-sm font-semibold text-gray-900">Dashboard</h1>
        <Suspense>
          <MonthFilter months={months} />
        </Suspense>
      </div>

      <div className="p-6 space-y-6">
        {/* Metric cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="metric-card">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Income</p>
            <p className="mt-1.5 text-xl font-semibold text-brand-500">{fmt(stats.income)}</p>
          </div>
          <div className="metric-card">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Expenses</p>
            <p className="mt-1.5 text-xl font-semibold text-danger-500">{fmt(stats.expense)}</p>
          </div>
          <div className="metric-card">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Savings</p>
            <p className={`mt-1.5 text-xl font-semibold ${stats.savings >= 0 ? "text-info-500" : "text-danger-500"}`}>
              {fmt(stats.savings)}
            </p>
          </div>
          <div className="metric-card">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Savings rate</p>
            <p className="mt-1.5 text-xl font-semibold text-gray-900">{stats.rate}%</p>
          </div>
        </div>

        {/* Bar chart */}
        {barData.length > 0 && (
          <div className="card">
            <h2 className="mb-4 text-sm font-medium text-gray-700">Income vs Expenses</h2>
            <div className="mb-3 flex gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-brand-500"></span>Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-danger-500"></span>Expenses
              </span>
            </div>
            <div className="flex items-end gap-2" style={{ height: 120 }}>
              {barData.map((b) => (
                <div key={b.label} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex w-full items-end gap-0.5" style={{ height: 100 }}>
                    <div
                      className="flex-1 rounded-t bg-brand-500 transition-all"
                      style={{ height: `${Math.round((b.income / maxVal) * 100)}%`, minHeight: 4 }}
                      title={fmt(b.income)}
                    />
                    <div
                      className="flex-1 rounded-t bg-danger-500 transition-all"
                      style={{ height: `${Math.round((b.expense / maxVal) * 100)}%`, minHeight: 4 }}
                      title={fmt(b.expense)}
                    />
                  </div>
                  <span className="text-[10px] text-gray-400">{b.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent transactions */}
        <div className="card">
          <h2 className="mb-4 text-sm font-medium text-gray-700">Recent transactions</h2>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">No transactions yet. Add your first income or expense.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Type</th>
                    <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Category</th>
                    <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-gray-400 hidden sm:table-cell">Note</th>
                    <th className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Date</th>
                    <th className="pb-2 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {recent.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="py-2.5">
                        {t.type === "income"
                          ? <span className="badge-income">↓ Income</span>
                          : <span className="badge-expense">↑ Expense</span>}
                      </td>
                      <td className="py-2.5 text-gray-600">
                        {t.type === "income" ? (t as any).source : (t as any).category}
                      </td>
                      <td className="py-2.5 text-gray-400 hidden sm:table-cell">
                        {(t as any).note || "—"}
                      </td>
                      <td className="py-2.5 text-gray-400 text-xs">{formatDate(t.date)}</td>
                      <td className={`py-2.5 text-right font-medium ${t.type === "income" ? "text-brand-500" : "text-danger-500"}`}>
                        {t.type === "income" ? "+" : "-"}{fmt(t.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
