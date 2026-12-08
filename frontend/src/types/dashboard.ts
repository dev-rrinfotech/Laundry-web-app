// types/dashboard.ts
export type DateFilterType = "MONTH" | "TOTAL" | "YEAR";

export type PieStat = {
  status?: string;
  paymentMethod?: string;
  _count?: { status: number };
  _sum?: { amount: number };
};
