"use client";

import { useEffect, useState } from "react";
import { createClient, calcBudgetStatuses, fmt, type Budget, type Expense } from "@/lib/supabase";
import Link from "next/link";

export default function BudgetAlerts({ month }: { month: string }) {
  const supabase = createClient();
  const [alerts, setAlerts] = useState<ReturnType<typeof calcBudgetStatuses>>([]);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ data: b }, { data: e }] = await Promise.all([
        supabase.from("budgets").select("*").eq("user_id", user.id),
        supabase.from("expenses").select("*").eq("user_id", user.id),
      ]);
      const statuses = calcBudgetStatuses(b ?? [], e ?? [], month);
      setAlerts(statuses.filter((s) => s.status !== "safe"));
    }
    load();
  }, [month]);

  if (alerts.length === 0) return null;

  const STATUS_STYLES = {
    warning: { bg: "#FEF3C7", text: "#92400E", icon: "⚠️" },
    over:    { bg: "#FAECE7", text: "#993C1D", icon: "🚨" },
  };

  return (
    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-medium uppercase tracking-wide text-amber-700">Budget alerts</p>
        <Link href="/budgets" className="text-xs text-amber-700 hover:underline">Manage budgets →</Link>
      </div>
      <div className="space-y-1.5">
        {alerts.map((a) => {
          const st = STATUS_STYLES[a.status as "warning" | "over"];
          return (
            <div key={a.category} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <span>{st.icon}</span>
                <span className="font-medium" style={{ color: st.text }}>{a.category}</span>
                <span className="text-xs" style={{ color: st.text }}>
                  {a.status === "over" ? "over budget" : `${a.percent}% used`}
                </span>
              </span>
              <span className="text-xs font-medium" style={{ color: st.text }}>
                {fmt(a.spent)} / {fmt(a.budget)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
