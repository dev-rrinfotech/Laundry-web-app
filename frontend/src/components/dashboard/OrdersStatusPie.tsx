// components/dashboard/OrdersStatusPie.tsx
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api";
import DateFilter from "./DateFilter";
import MonthSelect from "./MonthSelect";
import YearSelect from "./YearSelect";

export default function OrdersStatusPie() {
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
  const { data = [] } = useQuery({
    queryKey: ["orders-status", view, year, month],
    queryFn: () =>
      api
        .get(
          `/admin/dashboard/orders-status?year=${year}${
            view === "MONTH" ? `&month=${month}` : ""
          }`
        )
        .then((r) => r.data),
  });

  const chartData = data.map((d: any) => ({
    name: d.status,
    value: d._count.status,
  }));

  // -----------------------------
  // Status colors
  // -----------------------------
  const STATUS_COLORS: Record<string, string> = {
    pending: "#facc15",
    in_process: "#60a5fa",
    ready_for_delivery: "#a78bfa",
    delivered: "#4ade80",
    cancelled: "#f87171",
  };

  function formatStatus(status: string) {
    return status
      .toLowerCase()
      .replace(/_/g, " ")
      .replace(/^\w/, (c) => c.toUpperCase());
  }

  // -----------------------------
  // Legend
  // -----------------------------
  function PieLegend({
    data,
  }: {
    data: { name: string; value: number }[];
  }) {
    const total = data.reduce((sum, d) => sum + d.value, 0);

    return (
      <div className="space-y-2">
        {data.map((entry) => {
          const color = STATUS_COLORS[entry.name] || "#9ca3af";

          return (
            <div
              key={entry.name}
              className="flex items-center justify-between text-sm"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-sm"
                  style={{ backgroundColor: color }}
                />
                <span>{formatStatus(entry.name)}</span>
              </div>

              <span className="text-muted-foreground">
                {entry.value} (
                {total > 0
                  ? Math.round((entry.value / total) * 100)
                  : 0}
                %)
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  // -----------------------------
  // Pie label
  // -----------------------------
  const renderCustomizedLabel = ({
    cx,
    cy,
    midAngle,
    outerRadius,
    percent,
  }: any) => {
    const RADIAN = Math.PI / 180;
    const radius = outerRadius + 14;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        fill="#374151"
        textAnchor={x > cx ? "start" : "end"}
        dominantBaseline="central"
        fontSize={12}
        fontWeight={500}
      >
        {(percent * 100).toFixed(0)}%
      </text>
    );
  };

  // -----------------------------
  // UI
  // -----------------------------
  return (
    <div className="rounded-2xl border bg-white dark:bg-neutral-900 p-6">
      {/* Header */}
      <div className="flex justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg">Order Status</h3>
          <p className="text-xs text-muted-foreground">
            {view === "MONTH"
              ? "Status distribution for selected month"
              : "Status distribution for selected year"}
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-2 items-center">
          <DateFilter
            value={view}
            onChange={(v) => {
              if (v === "MONTH" || v === "YEAR") {
                setView(v);
              }
            }}
          />

          {view === "MONTH" && (
            <MonthSelect value={month} onChange={setMonth} />
          )}

          <YearSelect value={year} onChange={setYear} />
        </div>
      </div>

      {/* Content */}
      <div className="flex gap-6">
        {/* Legend */}
        <div className="w-1/2">
          <PieLegend data={chartData} />
        </div>

        {/* Pie */}
        <div className="w-1/2 h-[260px]">
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                innerRadius={45}
                labelLine={false}
                label={renderCustomizedLabel}
              >
                {chartData.map((entry: any) => (
                  <Cell
                    key={entry.name}
                    fill={STATUS_COLORS[entry.name] || "#9ca3af"}
                  />
                ))}
              </Pie>

              <Tooltip
                formatter={(value, name) => [
                  Number(value ?? 0),
                  formatStatus(String(name)),
                ]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
