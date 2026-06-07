"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { MONTHS } from "@/lib/supabase";

type Props = { months: string[] };

export default function MonthFilter({ months }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const current = params.get("month") ?? "all";

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const val = e.target.value;
    const url = new URL(window.location.href);
    if (val === "all") url.searchParams.delete("month");
    else url.searchParams.set("month", val);
    router.push(url.pathname + url.search);
  }

  return (
    <select
      value={current}
      onChange={onChange}
      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 outline-none focus:border-brand-500"
    >
      <option value="all">All months</option>
      {months.map((m) => {
        const [y, mo] = m.split("-");
        return (
          <option key={m} value={m}>
            {MONTHS[parseInt(mo) - 1]} {y}
          </option>
        );
      })}
    </select>
  );
}
