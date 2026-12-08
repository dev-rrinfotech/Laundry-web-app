// components/dashboard/ComplaintsStatusPie.tsx
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { api } from "../../api";
import DateFilter from "./DateFilter";
import MonthSelect from "./MonthSelect";
import YearSelect from "./YearSelect";
import type { PieLabelRenderProps } from "recharts";


// ------------------------------------
// Types
// ------------------------------------
type ComplaintStatusResponse = {
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "REJECTED";
  _count: {
    status: number;
  };
};

// ------------------------------------
// Colors (Complaint Status)
// ------------------------------------
const STATUS_COLORS: Record<string, string> = {
  OPEN: "#f87171",
  IN_PROGRESS: "#60a5fa",
  RESOLVED: "#4ade80",
  REJECTED: "#a855f7",
};

function formatStatus(status: string) {
  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

// ------------------------------------
// Custom Legend
// ------------------------------------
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

// ------------------------------------
// Percentage Label
// ------------------------------------

const renderPercentageLabel = (props: PieLabelRenderProps) => {
  const { cx, cy, midAngle, outerRadius, percent } = props;

  if (
    cx == null ||
    cy == null ||
    midAngle == null ||
    outerRadius == null ||
    percent == null
  ) {
    return null;
  }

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


// ------------------------------------
// Component
// ------------------------------------
export default function ComplaintsStatusPie() {
  const now = new Date();

  const [view, setView] = useState<"MONTH" | "YEAR">("MONTH");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  // ------------------------------------
  // Query Key (FIXED)
  // ------------------------------------
  const queryKey =
    view === "MONTH"
      ? ["complaints-status", view, year, month]
      : ["complaints-status", view, year];

  // ------------------------------------
  // Fetch data
  // ------------------------------------
  const { data = [] } = useQuery<ComplaintStatusResponse[]>({
    queryKey,
    queryFn: async () => {
      const res = await api.get("/admin/dashboard/complaints-status", {
        params: {
          year,
          ...(view === "MONTH" ? { month } : {}),
        },
      });
      return res.data;
    },
  });

  const chartData = data.map((d) => ({
    name: d.status,
    value: d._count.status,
  }));


  // ------------------------------------
  // UI
  // ------------------------------------
return (
  <div className="rounded-2xl border bg-white dark:bg-neutral-900 p-6">
    {/* Header – ALWAYS visible */}
    <div className="flex justify-between mb-4">
      <div>
        <h3 className="font-semibold text-lg">Complaint Status</h3>
        <p className="text-xs text-muted-foreground">
          {view === "MONTH"
            ? "Status distribution for selected month"
            : "Status distribution for selected year"}
        </p>
      </div>

      <div className="flex gap-2 items-center">
        <DateFilter
          value={view}
          onChange={(v) => {
            if (v !== view) setView(v);
          }}
        />

        {view === "MONTH" && (
          <MonthSelect value={month} onChange={setMonth} />
        )}

        <YearSelect value={year} onChange={setYear} />
      </div>
    </div>

    {/* Content */}
    {!chartData.length ? (
      <p className="text-sm text-muted-foreground">
        No complaint data available
      </p>
    ) : (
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
                label={renderPercentageLabel}
              >
                {chartData.map((entry) => (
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
    )}
  </div>
);

}
