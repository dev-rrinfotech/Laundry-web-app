// components/dashboard/KpiCards.tsx
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import DateFilter from "./DateFilter";
import MonthSelect from "./MonthSelect";
import YearSelect from "./YearSelect";
import { api } from "../../api";
import { useCurrency } from "../../hooks/useCurrency";
import { useTax } from "../../hooks/useTax";

export function KpiCards() {
  const now = new Date();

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
  // Selectors
  // -----------------------------
  const [view, setView] = useState<"MONTH" | "YEAR">("MONTH");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  // -----------------------------
  // Meta
  // -----------------------------
  const { data: taxData } = useTax(branchId, token);
  const { data: currency } = useCurrency(branchId, token);

  // -----------------------------
  // KPI Summary
  // -----------------------------
  const { data: summary } = useQuery({
    queryKey: ["dashboard-summary", view, year, month],
    queryFn: () =>
      api
        .get(
          `/admin/dashboard/summary?year=${year}${
            view === "MONTH" ? `&month=${month}` : ""
          }`
        )
        .then((r) => r.data),
  });

  // -----------------------------
  // Complaints KPI
  // -----------------------------
  const { data: complaints = [] } = useQuery({
    queryKey: ["complaints-status", view, year, month],
    queryFn: () =>
      api
        .get(
          `/admin/dashboard/complaints-status?year=${year}${
            view === "MONTH" ? `&month=${month}` : ""
          }`
        )
        .then((r) => r.data),
  });

  const totalComplaints = complaints.reduce(
    (sum: number, c: any) => sum + (c._count?.status ?? 0),
    0
  );

  // -----------------------------
  // Revenue (with tax)
  // -----------------------------
  const currencySymbol = currency?.currencySymbol || "₹";
  const subtotal = summary?.totalRevenue ?? 0;
  const cgst = taxData?.cgstPercent ?? 0;
  const sgst = taxData?.sgstPercent ?? 0;
  const discountAmt = Number(summary?.totalDiscount || 0);

  const Total =
    subtotal +
    (subtotal * cgst) / 100 +
    (subtotal * sgst) / 100;
  
  const grandTotal = (Total - discountAmt)

  const to2 = (n: number) => Number(n.toFixed(2));

  // -----------------------------
  // UI
  // -----------------------------
  return (
    <div className="flex items-start justify-between gap-4">
      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
        <div className="rounded-2xl border bg-white dark:bg-neutral-900 p-6">
          <h3 className="text-sm text-muted-foreground">Total Orders</h3>
          <p className="text-3xl font-bold">
            {summary?.totalOrders ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border bg-white dark:bg-neutral-900 p-6">
          <h3 className="text-sm text-muted-foreground">Total Revenue</h3>
          <p className="text-3xl font-bold">
            {currencySymbol}
            {to2(grandTotal)}
          </p>
        </div>

        <div className="rounded-2xl border bg-white dark:bg-neutral-900 p-6">
          <h3 className="text-sm text-muted-foreground">Total Complaints</h3>
          <p className="text-3xl font-bold">{totalComplaints}</p>
        </div>
      </div>

      {/* FILTERS */}
      <div className="flex justify-end">
        <div className="flex flex-col gap-2 items-end">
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
      </div>
  );
}
