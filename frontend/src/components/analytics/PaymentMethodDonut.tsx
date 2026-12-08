// components/dashboard/PaymentMethodDonut.tsx
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAnalytics } from "../../api/analytics";
import { COLORS } from "../../constants/chartColors";
import { Card } from "../../components/ui/card";
import { useCurrency } from "../../hooks/useCurrency";
import { useTax } from "../../hooks/useTax";
import DateFilter from "../dashboard/DateFilter";
import MonthSelect from "../dashboard/MonthSelect";
import YearSelect from "../dashboard/YearSelect";

type PaymentRow = {
  paymentMethod: string;
  _sum: {
    amount: number | null;
  };
};

export default function PaymentMethodDonut() {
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
  const { data: taxData } = useTax(branchId, token);
  const currencySymbol = currencyData?.currencySymbol ?? "₹";

  const cgst = taxData?.cgstPercent ?? 0;
  const sgst = taxData?.sgstPercent ?? 0;

  // -----------------------------
  // Fetch data
  // -----------------------------
  const { data = [], isLoading } = useQuery<PaymentRow[]>({
    queryKey: ["payment-split", view, year, month],
    queryFn: () =>
      fetchAnalytics("/admin/analytics/payments/split", {
        year,
        ...(view === "MONTH" ? { month } : {}),
      }),
  });

  // -----------------------------
  // Chart data
  // -----------------------------
  const chartData = data.map((d) => {
    const subtotal = Number(d._sum?.amount ?? 0);
    const taxAmount =
      (subtotal * cgst) / 100 + (subtotal * sgst) / 100;

    return {
      name: d.paymentMethod,
      value: subtotal + taxAmount, 
    };
  });


  // const total = chartData.reduce((sum, d) => sum + d.value, 0);

  // -----------------------------
  // UI
  // -----------------------------
  return (
    <Card className="p-6 h-full flex flex-col">
      {/* Header */}
      <div className="flex justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg">Payment Methods</h3>
          <p className="text-xs text-muted-foreground">
            {view === "MONTH"
              ? "Revenue split by payment type (selected month)"
              : "Revenue split by payment type (selected year)"}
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
            Loading payment data…
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            No payment data available
          </div>
        ) : (
          <div className="w-full h-[260px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={3}
                >
                  {chartData.map((_, i) => (
                    <Cell
                      key={i}
                      fill={COLORS[i % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value) => [
                    `${currencySymbol}${Number(value ?? 0).toLocaleString()}`,
                    "Amount",
                  ]}
                />

                <Legend
                  verticalAlign="bottom"
                  wrapperStyle={{ fontSize: "12px" }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Total */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">

            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
