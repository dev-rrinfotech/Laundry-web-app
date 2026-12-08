

export interface OrderItem {
  price: number | string;
  qty: number;
}

export interface TaxConfig {
  cgstPercent?: number;
  sgstPercent?: number;
  igstPercent?: number; // optional future use
}
//9786360639
export interface TotalsResult {
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  grandTotal: number;
}

/**
 * Calculate subtotal, CGST, SGST, IGST and grand total for any order.
 */
export function calculateOrderTotals(
  items: OrderItem[] = [],
  tax: TaxConfig = {}
): TotalsResult {
  // Subtotal
  const subtotal = items.reduce((sum, item) => {
    const price = Number(item.price) || 0;
    const qty = Number(item.qty) || 0;
    return sum + price * qty;
  }, 0);

  // Taxes
  const cgst = ((tax.cgstPercent ?? 0) * subtotal) / 100;
  const sgst = ((tax.sgstPercent ?? 0) * subtotal) / 100;
  const igst = ((tax.igstPercent ?? 0) * subtotal) / 100;

  // Grand Total
  const grandTotal = subtotal + cgst + sgst + igst;

  return {
    subtotal,
    cgst,
    sgst,
    igst,
    grandTotal,
  };
}
