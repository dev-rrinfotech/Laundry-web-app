// components/dashboard/BranchComparisonChart.tsx
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAnalytics } from "../../api/analytics";
import { Card } from "../../components/ui/card";
import DateFilter from "../dashboard/DateFilter";
import MonthSelect from "../dashboard/MonthSelect";
import YearSelect from "../dashboard/YearSelect";

type BranchComparisonRow = {
  branch: string;
  revenue: number;
  orders: number;
};

export default function BranchComparisonChart() {
  const now = new Date();

  // -----------------------------
  // Filters
  // -----------------------------
  const [view, setView] = useState<"MONTH" | "YEAR">("MONTH");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  // -----------------------------
  // Fetch data
  // -----------------------------
  const { data = [], isLoading } = useQuery<BranchComparisonRow[]>({
    queryKey: ["branch-comparison", view, year, month],
    queryFn: () =>
      fetchAnalytics("/admin/analytics/branches/compare", {
        year,
        ...(view === "MONTH" ? { month } : {}),
      }),
  });

  // -----------------------------
  // UI
  // -----------------------------
  return (
    <Card className="p-6 h-full flex flex-col">
      {/* Header */}
      <div className="flex justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg">
            Branch Performance Comparison
          </h3>
          <p className="text-xs text-muted-foreground">
            {view === "MONTH"
              ? "Revenue vs orders by branch (selected month)"
              : "Revenue vs orders by branch (selected year)"}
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

      {/* Body */}
      <div className="flex-1 w-full">
        {isLoading ? (
          <div className="h-full w-full flex items-center justify-center text-sm text-muted-foreground">
            Loading branch analytics…
          </div>
        ) : data.length === 0 ? (
          <div className="h-full w-full flex items-center justify-center text-sm text-muted-foreground">
            No data available for selected period
          </div>
        ) : (
          <div className="w-full h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                barSize={32}
                margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
              >
                <XAxis
                  dataKey="branch"
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                />

                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                />

                <Tooltip
                  cursor={{ fill: "rgba(0,0,0,0.04)" }}
                />

                <Legend
                  wrapperStyle={{ fontSize: "12px" }}
                />

                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill="#22c55e"
                  radius={[6, 6, 0, 0]}
                />

                <Bar
                  dataKey="orders"
                  name="Orders"
                  fill="#3b82f6"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Card>
  );
}
