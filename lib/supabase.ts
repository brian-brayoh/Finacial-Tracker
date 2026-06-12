import { createBrowserClient } from "@supabase/ssr";

export const createClient = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

// ─── Types ───────────────────────────────────────────────────────────────────

export type Income = {
  id: string;
  user_id: string;
  amount: number;
  source: string;
  date: string;
  created_at: string;
};

export type Expense = {
  id: string;
  user_id: string;
  amount: number;
  category: string;
  note: string | null;
  date: string;
  created_at: string;
};

export type Transaction =
  | (Income & { type: "income" })
  | (Expense & { type: "expense" });

export type Budget = {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  created_at: string;
};

export type BudgetStatus = {
  category: string;
  budget: number;
  spent: number;
  percent: number;
  remaining: number;
  status: "safe" | "warning" | "over";
};

export type Recurring = {
  id: string;
  user_id: string;
  type: "income" | "expense";
  amount: number;
  category?: string;
  source?: string;
  note?: string;
  frequency: "weekly" | "monthly" | "yearly";
  next_date: string;
  active: boolean;
  created_at: string;
};

// ─── Constants ───────────────────────────────────────────────────────────────

export const INCOME_SOURCES = ["Salary", "Freelance", "Business", "Investment", "Other"] as const;
export const EXPENSE_CATEGORIES = ["Rent", "Food", "Transport", "Parents", "Utilities", "Personal"] as const;
export const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"] as const;
export const FREQUENCIES = ["weekly", "monthly", "yearly"] as const;

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function fmt(amount: number) {
  return "KES " + amount.toLocaleString("en-KE");
}

export function calcStats(transactions: Transaction[]) {
  const income = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const savings = income - expense;
  const rate = income > 0 ? Math.round((savings / income) * 100) : 0;
  return { income, expense, savings, rate };
}

export function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  return `${MONTHS[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
}

export function calcBudgetStatuses(
  budgets: Budget[],
  expenses: Expense[],
  month: string
): BudgetStatus[] {
  const monthlyExpenses = month === "all"
    ? expenses
    : expenses.filter((e) => e.date.slice(0, 7) === month);

  return budgets.map((b) => {
    const spent = monthlyExpenses
      .filter((e) => e.category === b.category)
      .reduce((s, e) => s + e.amount, 0);
    const percent = Math.round((spent / b.amount) * 100);
    const remaining = b.amount - spent;
    const status: "safe" | "warning" | "over" =
      percent >= 100 ? "over" : percent >= 80 ? "warning" : "safe";
    return { category: b.category, budget: b.amount, spent, percent, remaining, status };
  });
}

export function nextDateAfter(date: string, frequency: "weekly" | "monthly" | "yearly"): string {
  const d = new Date(date);
  if (frequency === "weekly")  d.setDate(d.getDate() + 7);
  if (frequency === "monthly") d.setMonth(d.getMonth() + 1);
  if (frequency === "yearly")  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().split("T")[0];
}