import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { fmt, formatDate, type Transaction } from "@/lib/supabase";
import MonthFilter from "@/components/MonthFilter";
import Link from "next/link";

async function getData(month: string | undefined) {
  const supabase = createServerComponentClient({ cookies });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { transactions: [] as Transaction[], months: [] as string[] };

  const [{ data: income }, { data: expenses }] = await Promise.all([
    supabase.from("income").select("*").eq("user_id", user.id),
    supabase.from("expenses").select("*").eq("user_id", user.id),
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

  return {
    transactions: filtered.sort((a, b) => b.date.localeCompare(a.date)),
    months,
  };
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: { month?: string };
}) {
  const { transactions, months } = await getData(searchParams.month);

  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-3.5">
        <h1 className="text-sm font-semibold text-gray-900">Transactions</h1>
        <Suspense>
          <MonthFilter months={months} />
        </Suspense>
      </div>

      <div className="p-6">
        {transactions.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-sm text-gray-400 mb-4">No transactions found.</p>
            <div className="flex justify-center gap-3">
              <Link href="/income" className="btn-primary">Add income</Link>
              <Link href="/expense" className="btn-danger">Add expense</Link>
            </div>
          </div>
        ) : (
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Type</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Category / Source</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400 hidden sm:table-cell">Note</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Date</th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {transactions.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        {t.type === "income"
                          ? <span className="badge-income">↓ Income</span>
                          : <span className="badge-expense">↑ Expense</span>}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        <span className="rounded-full border border-gray-100 bg-gray-50 px-2.5 py-0.5 text-xs text-gray-600">
                          {t.type === "income" ? (t as any).source : (t as any).category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 hidden sm:table-cell">
                        {(t as any).note || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">{formatDate(t.date)}</td>
                      <td className={`px-4 py-3 text-right font-medium ${t.type === "income" ? "text-brand-500" : "text-danger-500"}`}>
                        {t.type === "income" ? "+" : "-"}{fmt(t.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
