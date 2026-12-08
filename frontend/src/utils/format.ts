// utils/format.ts (or inside OrderManagement.tsx)
export const formatMoney = (value: unknown): string => {
  if (value === null || value === undefined) return "0.00";

  // Already a number
  if (typeof value === "number") {
    return value.toFixed(2);
  }

  // String (probably "12.34")
  if (typeof value === "string") {
    const n = parseFloat(value);
    return Number.isFinite(n) ? n.toFixed(2) : "0.00";
  }

  // BigInt
  if (typeof value === "bigint") {
    try {
      return Number(value).toFixed(2);
    } catch {
      return "0.00";
    }
  }

  // Decimal-like object (Prisma Decimal or decimal.js)
  if (typeof value === "object") {
    // decimal.js / Prisma Decimal often exposes toNumber or toString
    const anyVal: any = value;
    if (typeof anyVal.toNumber === "function") {
      try {
        return anyVal.toNumber().toFixed(2);
      } catch {
        // fallthrough
      }
    }
    if (typeof anyVal.toString === "function") {
      const n = parseFloat(anyVal.toString());
      return Number.isFinite(n) ? n.toFixed(2) : "0.00";
    }
  }

  // Fallback
  return "0.00";
};
