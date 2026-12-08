import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import DateFilter from "./DateFilter";
import MonthSelect from "./MonthSelect";
import YearSelect from "./YearSelect";
import { api } from "../../api";
import { useTrendChart } from "../../hooks/useTrendChart";
import { useTax } from "../../hooks/useTax";
import { useCurrency } from "../../hooks/useCurrency";


export default function RevenueTrendLine() {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";

  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const branchId = decoded?.branchId ?? null;

  const { data: taxData } = useTax(branchId, token);
  const { data: currency } = useCurrency(branchId, token);

  const cgst = taxData?.cgstPercent ?? 0;
  const sgst = taxData?.sgstPercent ?? 0;

  const now = new Date();

  const [view, setView] = useState<"MONTH" | "YEAR">("MONTH");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const { data = [] } = useQuery({
    queryKey: ["revenue-trend", view, year, month],
    queryFn: () =>
      api.get(
        `/admin/dashboard/revenue-trend?year=${year}${
          view === "MONTH" ? `&month=${month}` : ""
        }`
      ).then((r) => r.data),
  });


  const { data: baseData, xAxisProps } =
    useTrendChart(view, data, year, month);

  //  apply tax to each data point
  const chartData = baseData.map((d: any) => {
    const subtotal = d.value;
    const taxAmount =
      (subtotal * cgst) / 100 + (subtotal * sgst) / 100;

    return {
      ...d,
      value: subtotal + taxAmount, 
    };
  });


  return (
    <div className="rounded-2xl border bg-white dark:bg-neutral-900 p-6">
      {/* Header */}
      <div className="flex justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg">Revenue Trend</h3>
          <p className="text-xs text-muted-foreground">
            {view === "MONTH"
              ? "Daily revenue for selected month"
              : "Monthly revenue for selected year"}
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-2 items-center">
          <DateFilter value={view} onChange={setView} />

          {view === "MONTH" && (
            <MonthSelect value={month} onChange={setMonth} />
          )}

          <YearSelect value={year} onChange={setYear} />
        </div>
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="4 4" vertical={false} />
          <XAxis
            {...xAxisProps}
            angle={45}
            textAnchor="start"
            height={50}
            tick={{ fontSize: 9 }}
          />
          <YAxis tickFormatter={(v) => `₹${v}`} />
          <Tooltip
            formatter={(v: any) => [
              `${currency?.currencySymbol || "₹"}${parseFloat(v || 0).toFixed(2)}`,
              "Revenue (incl. tax)",
            ]}
          />

          <Line
            type="monotone"
            dataKey="value"
            stroke="#16a34a"
            strokeWidth={3}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
