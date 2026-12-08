import { useMemo } from "react";

export type TrendView = "MONTH" | "YEAR";

type RawPoint = {
  count?: number;
  amount?: number;
  date?: string;
};

export function useTrendChart(
  view: TrendView,
  rawData: RawPoint[],
  selectedYear: number,
  selectedMonth: number
)
 {
  // -----------------------------
  // 1️ Normalize Data
  // -----------------------------
  const normalizedData = useMemo(() => {
    // ---------- MONTH ----------
    if (view === "MONTH") {
    const daysInMonth = new Date(
        selectedYear,
        selectedMonth,
        0
    ).getDate();

    const map = new Map<number, number>();

    rawData.forEach((d) => {
        if (!d.date) return;

        const date = new Date(d.date);
        if (
        date.getFullYear() === selectedYear &&
        date.getMonth() + 1 === selectedMonth
        ) {
        const day = date.getDate();
        map.set(
            day,
            (map.get(day) || 0) +
            Number(d.count ?? d.amount ?? 0)
        );
        }
    });

    return Array.from({ length: daysInMonth }, (_, i) => ({
        day: i + 1,
        value: map.get(i + 1) || 0,
    }));
    }


    // ---------- YEAR ----------
    const map = new Map<number, number>();

    rawData.forEach((d) => {
      if (!d.date) return;

      const date = new Date(d.date);
      if (date.getFullYear() !== selectedYear) return;

      const month = date.getMonth() + 1;
      map.set(
        month,
        (map.get(month) || 0) + Number(d.count ?? d.amount ?? 0)
      );
    });

    return Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      value: map.get(i + 1) || 0,
    }));
 }, [view, rawData, selectedYear, selectedMonth]);


  // -----------------------------
  // 2️ X-Axis Config
  // -----------------------------
    const xAxisProps = useMemo(() => {
    // ---------- MONTH ----------
    if (view === "MONTH") {
        return {
        dataKey: "day",
        ticks: normalizedData.map((d: any) => d.day),
        tickFormatter: (v: number) => String(v),
        interval: 0, 
        };
    }

    // ---------- YEAR ----------
    return {
        dataKey: "month",
        ticks: Array.from({ length: 12 }, (_, i) => i + 1),
        tickFormatter: (v: number) =>
        new Date(0, v - 1).toLocaleString("default", {
            month: "short",
        }),
        interval: 0, 
    };
    }, [view, normalizedData]);


  return {
    data: normalizedData,
    xAxisProps,
  };
}
