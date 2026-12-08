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

export default function OrdersTrendLine() {
  const now = new Date();

  // -----------------------------
  // Filters
  // -----------------------------
  const [view, setView] = useState<"MONTH" | "YEAR">("MONTH");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  // -----------------------------
  // Fetch raw orders
  // -----------------------------
  const { data = [], isLoading } = useQuery({
    queryKey: ["orders-trend", year],
    queryFn: () =>
      api
        .get(`/admin/dashboard/orders-trend?year=${year}`)
        .then((r) => r.data),
  });

  // -----------------------------
  // Normalize using shared hook
  // -----------------------------
  const { data: chartData, xAxisProps } =
    useTrendChart(view, data, year, month);

  return (
    <div className="rounded-2xl border bg-white dark:bg-neutral-900 p-6 h-full flex flex-col">
      {/* Header */}
      <div className="flex justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg">Orders Trend</h3>
          <p className="text-xs text-muted-foreground">
            {view === "MONTH"
              ? "Daily order count for selected month"
              : "Monthly order count for selected year"}
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-2 items-center">
          <DateFilter
            value={view}
            onChange={(v) => {
              if (v === "MONTH" || v === "YEAR") setView(v);
            }}
          />

          {view === "MONTH" && (
            <MonthSelect value={month} onChange={setMonth} />
          )}

          <YearSelect value={year} onChange={setYear} />
        </div>
      </div>

      {/* Chart */}
      <div className="flex-1 min-h-[240px]">
        {isLoading ? (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            Loading trend…
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            No trend data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData}>
              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                opacity={0.5}
              />

              <XAxis
                {...xAxisProps}
                angle={45}
                textAnchor="start"
                height={50}
                tick={{ fontSize: 9 }}
              />

              <YAxis allowDecimals={false} width={32} />

              <Tooltip
                labelFormatter={(v) =>
                  view === "MONTH" ? `Day ${v}` : v
                }
                formatter={(v: any) => [`${parseFloat(v || 0)}`, "Orders"]}
              />

              <Line
                type="monotone"
                dataKey="value"           
                stroke="#2563eb"
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
