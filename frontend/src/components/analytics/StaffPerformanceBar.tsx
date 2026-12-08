// components/dashboard/StaffPerformanceBar.tsx
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAnalytics } from "../../api/analytics";
import { Card } from "../../components/ui/card";
import DateFilter from "../dashboard/DateFilter";
import MonthSelect from "../dashboard/MonthSelect";
import YearSelect from "../dashboard/YearSelect";

type StaffPerformanceRow = {
  staffName: string;
  orders: number;
};

export default function StaffPerformanceBar() {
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
  const { data = [], isLoading } = useQuery<StaffPerformanceRow[]>({
    queryKey: ["staff-performance", view, year, month],
    queryFn: () =>
      fetchAnalytics("/admin/analytics/staff/performance", {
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
          <h3 className="font-semibold text-lg">Staff Performance</h3>
          <p className="text-xs text-muted-foreground">
            {view === "MONTH"
              ? "Orders handled by staff (selected month)"
              : "Orders handled by staff (selected year)"}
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
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            Loading staff performance…
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            No staff activity data available
          </div>
        ) : (
          <div className="w-full h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                barSize={26}
                margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />

                <XAxis
                  dataKey="staffName"
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                />

                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  allowDecimals={false}
                />

                <Tooltip
                  formatter={(value) => [
                    Number(value ?? 0),
                    "Orders",
                  ]}
                />

                <Bar
                  dataKey="orders"
                  fill="#f59e0b"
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
