export const currencySymbols: Record<string, string> = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
  AED: "د.إ",
  CAD: "C$",
  AUD: "A$",
  SGD: "S$",
  MYR: "RM",
  LKR: "Rs",
  PKR: "₨",
};

export function getCurrencySymbol(code: string): string {
  return currencySymbols[code] || code;
}
