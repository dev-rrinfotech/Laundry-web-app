// components/dashboard/PeakHoursChart.tsx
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

type PeakHourRow = {
  hour: string; // e.g. "10:00"
  count: number;
};

export default function PeakHoursChart() {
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
  const { data = [], isLoading } = useQuery<PeakHourRow[]>({
    queryKey: ["peak-hours", view, year, month],
    queryFn: () =>
      fetchAnalytics("/admin/analytics/orders/peak-hours", {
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
          <h3 className="font-semibold text-lg">Peak Order Hours</h3>
          <p className="text-xs text-muted-foreground">
            {view === "MONTH"
              ? "Order volume by hour (selected month)"
              : "Order volume by hour (selected year)"}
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
            Loading peak hours…
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            No order data available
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
                  dataKey="hour"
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
                  dataKey="count"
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
