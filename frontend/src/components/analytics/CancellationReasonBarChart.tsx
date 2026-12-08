import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api";

export default function CancellationReasonBarChart() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["cancellation-reasons"],
    queryFn: () =>
      api
        .get("/admin/analytics/cancellation-reasons")
        .then((r) => r.data),
  });

  return (
    <div className="rounded-2xl border bg-white dark:bg-neutral-900 p-6 h-full">
      <div className="mb-4">
        <h3 className="font-semibold text-lg">Cancellation Reasons</h3>
        <p className="text-xs text-muted-foreground">
          Most common reasons for order cancellation
        </p>
      </div>

      <div className="h-[300px]">
        {isLoading ? (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            Loading reasons…
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            No cancellation reasons found
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 20, left: 0, bottom: 60 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                opacity={0.4}
              />

              {/* X Axis → Reason */}
              <XAxis
                dataKey="reason"
                interval={0}
                angle={-30}
                textAnchor="end"
                height={60}
                tick={{ fontSize: 11 }}
              />

              {/* Y Axis → Count */}
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11 }}
              />

              <Tooltip
                cursor={{ fill: "rgba(239,68,68,0.08)" }}
                formatter={(v: any) => [`${v}`, "Cancellations"]}
              />

              <Bar
                dataKey="count"
                fill="#ef4444"
                radius={[6, 6, 0, 0]}
                maxBarSize={48}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
