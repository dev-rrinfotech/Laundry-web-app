// components/dashboard/RevenueByServiceBar.tsx
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAnalytics } from "../../api/analytics";
import { Card } from "../../components/ui/card";
import { useCurrency } from "../../hooks/useCurrency";
import DateFilter from "../dashboard/DateFilter";
import MonthSelect from "../dashboard/MonthSelect";
import YearSelect from "../dashboard/YearSelect";

type RevenueRow = {
  service: string;
  revenue: number;
};

export default function RevenueByServiceBar() {
  const now = new Date();

  // -----------------------------
  // Filters
  // -----------------------------
  const [view, setView] = useState<"MONTH" | "YEAR">("MONTH");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  // -----------------------------
  // Auth / Branch
  // -----------------------------
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";

  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const branchId = decoded?.branchId ?? null;

  // -----------------------------
  // Currency
  // -----------------------------
  const { data: currencyData } = useCurrency(branchId, token);
  const currencySymbol = currencyData?.currencySymbol ?? "₹";

  // -----------------------------
  // Fetch analytics
  // -----------------------------
  const { data = [], isLoading } = useQuery<RevenueRow[]>({
    queryKey: ["revenue-by-service", view, year, month],
    queryFn: () =>
      fetchAnalytics("/admin/analytics/revenue/service", {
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
          <h3 className="font-semibold text-lg">Revenue by Service</h3>
          <p className="text-xs text-muted-foreground">
            {view === "MONTH"
              ? "Service-wise revenue for selected month"
              : "Service-wise revenue for selected year"}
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
            Loading service revenue…
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            No revenue data available
          </div>
        ) : (
          <div className="w-full h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
                barSize={22}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />

                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  tickFormatter={(v) =>
                    `${currencySymbol}${Number(v || 0).toLocaleString()}`
                  }
                />

                <YAxis
                  type="category"
                  dataKey="service"
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                  width={140}
                />

                <Tooltip
                  formatter={(value) => [
                    `${currencySymbol}${Number(value || 0).toLocaleString()}`,
                    "Revenue",
                  ]}
                />

                <Bar
                  dataKey="revenue"
                  fill="#22c55e"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Card>
  );
}
