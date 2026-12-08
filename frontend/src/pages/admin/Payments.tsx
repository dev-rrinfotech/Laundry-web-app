import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api";
import toast from "react-hot-toast";

import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

import {
  CreditCard,
  Search,
  CheckCircle,
} from "lucide-react";

import { useTax } from "../../hooks/useTax";
import { useCurrency } from "../../hooks/useCurrency";
import { Eye, HandCoins } from "lucide-react";
import { useNavigate } from "react-router-dom";


/* ----------------------------------------------------
   TYPES
---------------------------------------------------- */
type PaymentRow = {
  id: number;
  orderCode: string;
  invoiceNo: string;
  customerName: string;
  amount: number;
  method: "CASH" | "UPI" | "CARD" | "WALLET";
  paymentId: number | null;
};

/* ----------------------------------------------------
   HELPERS (same as Order Management)
---------------------------------------------------- */
function to2(n: number) {
  return Number(n.toFixed(2));
}

function calculateOrderTotals(items: any[] = [], tax: any = {}) {
  const subtotalRaw = items.reduce((sum, item) => {
    const price = Number(item.price) || 0;
    const qty = Number(item.qty) || 0;
    return sum + price * qty;
  }, 0);

  const subtotal = to2(subtotalRaw);
  const cgst = to2(((tax?.cgstPercent ?? 0) * subtotal) / 100);
  const sgst = to2(((tax?.sgstPercent ?? 0) * subtotal) / 100);

  return {
    subtotal,
    cgst,
    sgst,
    grandTotal: to2(subtotal + cgst + sgst),
  };
}

function addTotalsToOrders(raw: any, tax: any) {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.orders)
    ? raw.orders
    : [];

  return list.map((o: any) => ({
    ...o,
    ...calculateOrderTotals(o.items || [], tax),
  }));
}

/* ====================================================
   PAYMENTS PAGE
==================================================== */
export default function PaymentsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();


  /* ---------------- AUTH ---------------- */
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";

  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const branchId = decoded?.branchId ?? null;

  /* ---------------- HOOKS ---------------- */
  const { data: taxData } = useTax(branchId, token);
  const { data: currency } = useCurrency(branchId, token);
  const currencySymbol = currency?.currencySymbol || "₹";

  /* ---------------- STATE ---------------- */
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [payMethod, setPayMethod] =
    useState<"CASH" | "UPI" | "CARD">("CASH");

  /* ---------------- FETCH ORDERS ---------------- */
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["ordersList", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const res = await api.get(`/admin/orders?branchId=${branchId}`);
      return addTotalsToOrders(res.data || [], taxData);
    },
  });

  /* ---------------- PAYMENT ROWS ---------------- */

    function calculateFinalAmount(
    items: any[] = [],
    tax: any = {},
    discountAmt: number = 0
    ) {
    // Subtotal
    const subtotal = items.reduce((sum, i) => {
        return sum + (Number(i.price) || 0) * (Number(i.qty) || 0);
    }, 0);  

    // Tax
    const cgst = (subtotal * (tax?.cgstPercent ?? 0)) / 100;
    const sgst = (subtotal * (tax?.sgstPercent ?? 0)) / 100;
    const total = (subtotal + cgst + sgst)
    const grandTotal = ( total - discountAmt)

    return Number((grandTotal).toFixed(2));
    }

    const paymentRows: PaymentRow[] = useMemo(() => {
    return orders
        .filter(
        (o: any) =>
            o.status === "delivered" &&
            o.paymentStatus === "CREDIT"
        )
        .map((o: any) => {
        const discountAmt = Number(o.invoice?.discountAmount) || 0;


        const finalAmount = calculateFinalAmount(
            o.items || [],
            taxData,
            discountAmt
        );

        return {
            id: Number(o.id),
            orderCode: o.orderCode,
            invoiceNo: o.invoice?.invoiceNo || "-",
            customerName: o.customer?.name || "-",
            amount: finalAmount,         
            method: o.payments?.[0]?.paymentMethod || "CASH",
            paymentId: o.payments?.[0]?.id || null,
        };
        });
    }, [orders, taxData]);


  /* ---------------- SEARCH FILTER ---------------- */
  const filteredPayments = useMemo(() => {
    if (!search) return paymentRows;

    const q = search.toLowerCase();
    return paymentRows.filter((p) =>
      (
        p.orderCode +
        p.invoiceNo +
        p.customerName +
        p.method
      )
        .toLowerCase()
        .includes(q)
    );
  }, [paymentRows, search]);

  /* ---------------- TOTALS ---------------- */
    const successRevenue = useMemo(() => {
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    return orders.reduce((sum: number, o: any) => {
        const successPayment = o.payments?.find(
        (p: any) => p.status === "SUCCESS"
        );

        if (!successPayment) return sum;
        if (new Date(o.createdAt) < start) return sum;

        const discountAmt = Number(o.invoice?.discountAmount) || 0;

        const finalAmount = calculateFinalAmount(
        o.items || [],
        taxData,
        discountAmt
        );

        return sum + finalAmount;
    }, 0);
    }, [orders, taxData]);




  const pendingCredit = useMemo(() => {
    return filteredPayments.reduce(
      (sum, p) => sum + p.amount,
      0
    );
  }, [filteredPayments]);

  /* ---------------- SELECTION ---------------- */
  const toggleSelect = (id: number) => {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  };

  const selectAll = () => {
    setSelected(
      selected.length === filteredPayments.length
        ? []
        : filteredPayments.map((p) => p.id)
    );
  };


  /* ---------------- SETTLE PAYMENT ---------------- */
async function confirmPayment() {
  if (!selected.length) return;

  try {
    await api.post("/admin/payments/settle", {
      orderIds: selected,
      method: payMethod,
    });

    toast.success("Payment settled successfully");

    setSelected([]);
    setShowModal(false);

    queryClient.invalidateQueries({
      queryKey: ["ordersList", branchId],
    });
  } catch (err: any) {
    console.error("Payment settle failed", err);

    const message =
      err?.response?.data?.error ||
      err?.response?.data?.message ||
      "Failed to settle payment. Please try again.";

    toast.error(message);
  }
}


const selectedOrders = filteredPayments.filter((p) =>
  selected.includes(p.id)
);

const selectedTotalAmount = selectedOrders.reduce(
  (sum, o) => sum + o.amount,
  0
);

const handleOrderView = (orderId: number) => {
  if (!decoded?.role) return;

  if (["admin", "superadmin"].includes(decoded.role)) {
    navigate(`/admin/orders/${orderId}`);
    return;
  }

  if (decoded.role === "staff") {
    navigate(`/staff/orders/${orderId}`);
    return;
  }

  navigate("/");
};


  /* ==================================================== */
return (
  <div className="p-6 space-y-6 animate-fadeIn bg-gray-50 dark:bg-neutral-900 min-h-screen">

    {/* HEADER */}
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-indigo-100 text-indigo-600">
          <CreditCard className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Payments</h1>
          <p className="text-sm text-gray-500">
            Settle delivered credit orders
          </p>
        </div>
      </div>
    </div>

    {/* SEARCH */}
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <Search className="w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search by Order ID, Invoice, Customer, Method"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border-none focus-visible:ring-0"
        />
      </div>
    </Card>

    {/* SUMMARY */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

      {/* MONTHLY REVENUE */}
      <Card className="p-5 bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg">
        <p className="text-sm opacity-80">
          Revenue (This Month)
        </p>
        <p className="text-3xl font-bold mt-1">
          {currencySymbol} {successRevenue.toFixed(2)}
        </p>
      </Card>

      {/* PENDING CREDIT */}
      <Card className="p-5 bg-gradient-to-r from-red-500 to-rose-600 text-white shadow-lg">
        <p className="text-sm opacity-80">
          Pending Credit
        </p>
        <p className="text-3xl font-bold mt-1">
          {currencySymbol} {pendingCredit.toFixed(2)}
        </p>
      </Card>
    </div>

    {/* TABLE */}
    <Card className="overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 sticky top-0 z-10">
            <tr className="text-gray-600">
              <th className="p-3 text-center">
                <input
                  type="checkbox"
                  checked={
                    selected.length === filteredPayments.length &&
                    filteredPayments.length > 0
                  }
                  onChange={selectAll}
                />
              </th>
              <th className="p-3 text-left">Order</th>
              <th className="p-3 text-left">Invoice</th>
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-right">Amount</th>
              <th className="p-3 text-left">Method</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-center">Actions</th>

            </tr>
          </thead>

          <tbody>
            {isLoading && (
              <tr >
                <td colSpan={7} className="p-8 text-center text-gray-500">
                  Loading payments…
                </td>
              </tr>
            )}

            {!isLoading &&
              filteredPayments.map((p) => (
                <tr
                  key={p.id}
                    className={`border-t transition ${
                    selected.includes(p.id) ? "bg-green-300" : "hover:bg-gray-50"
                    }`}
                    >
                  <td className="p-3 text-center">
                    <input
                      type="checkbox"
                      checked={selected.includes(p.id)}
                      onChange={() => toggleSelect(p.id)}
                    />
                  </td>

                  <td className="p-3 font-medium">{p.orderCode}</td>
                  <td className="p-3">{p.invoiceNo}</td>
                  <td className="p-3">{p.customerName}</td>

                  <td className="p-3 text-right font-semibold">
                    {currencySymbol} {p.amount.toFixed(2)}
                  </td>

                  <td className="p-3">{p.method}</td>

                 <td className="p-3">
                    <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-700 font-semibold">
                        CREDIT
                    </span>
                    </td>

                    {/* ACTIONS */}
                    <td className="p-3 text-center">
                    <div className="flex items-center justify-center gap-2">

                        {/* VIEW ORDER */}
                        <button
                        title="View Order"
                        onClick={() => handleOrderView(p.id)}
                        className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600 hover:text-gray-900 transition"
                        >
                        <Eye className="w-4 h-4" />
                        </button>

                        {/*  PAY NOW */}
                        <button
                        title="Pay Now"
                        onClick={() => {
                            setSelected([p.id]);   // select only this order
                            setShowModal(true);    // open same modal
                        }}
                        className="p-1.5 rounded-md hover:bg-green-100 text-green-600 hover:text-green-700 transition"
                        >
                        <HandCoins className="w-4 h-4" />
                        </button>

                    </div>
                    </td>

                </tr>
              ))}

            {!isLoading && !filteredPayments.length && (
              <tr>
                <td
                  colSpan={7}
                  className="p-8 text-center text-gray-400"
                >
                  No pending credit payments
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>

    {/* ACTION BAR */}
    <div className="flex justify-end">
      <Button
        disabled={!selected.length}
        onClick={() => setShowModal(true)}
        className="px-6"
      >
        Make Payment ({selected.length})
      </Button>
    </div>

    {/* MODAL */}
    {showModal && (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
        <Card className="
        w-full max-w-2xl
        max-h-[85vh]
        p-6
        flex flex-col
        shadow-2xl
        rounded-2xl
        ">
        
        {/* HEADER */}
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold">
            Settle Payment
            </h3>
            <span className="text-sm text-gray-500">
            {selectedOrders.length} order(s)
            </span>
        </div>

        {/* SCROLLABLE ORDER LIST */}
        <div className="
            flex-1
            overflow-y-auto
            border
            rounded-xl
            p-4
            bg-gray-50
            space-y-2
        ">
            {selectedOrders.map((o) => (
            <div
                key={o.id}
                className="
                flex justify-between items-center
                text-sm
                p-2
                rounded-lg
                bg-white
                shadow-sm
                "
            >
                <div>
                <p className="font-medium">{o.orderCode}</p>
                <p className="text-xs text-gray-500">
                    Invoice: {o.invoiceNo}
                </p>
                </div>

                <p className="font-semibold">
                {currencySymbol}{o.amount.toFixed(2)}
                </p>
            </div>
            ))}

            {!selectedOrders.length && (
            <p className="text-center text-gray-400">
                No orders selected
            </p>
            )}
        </div>

        {/* FOOTER (STICKY SUMMARY + ACTIONS) */}
        <div className="
            border-t
            mt-4
            pt-4
            space-y-3
        ">
            {/* TOTAL */}
            <div className="flex justify-between items-center text-lg font-semibold">
            <span>Total Amount</span>
            <span className="text-green-600">
                {currencySymbol}{selectedTotalAmount.toFixed(2)}
            </span>
            </div>

            {/* PAYMENT METHOD */}
            <select
            className="border rounded-lg p-2 w-full"
            value={payMethod}
            onChange={(e) =>
                setPayMethod(e.target.value as any)
            }
            >
            <option value="CASH">Cash</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="WALLET">Wallet</option>
            </select>

            {/* ACTIONS */}
            <div className="grid grid-cols-2 gap-3">
            <Button
                className="w-full"
                onClick={confirmPayment}
                disabled={!selectedOrders.length}
            >
                <CheckCircle className="w-4 h-4 mr-2" />
                Confirm Payment
            </Button>

            <Button
                variant="secondary"
                className="w-full"
                onClick={() => setShowModal(false)}
            >
                Cancel
            </Button>
            </div>
        </div>
        </Card>
    </div>
    )}


  </div>
);

}
