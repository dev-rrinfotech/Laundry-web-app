import { useEffect, useState, useMemo } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../../api";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { useTax } from "../../hooks/useTax";
import { useCurrency } from "../../hooks/useCurrency";
import { Printer } from "lucide-react";
import toast from "react-hot-toast";
import { Separator } from "../../components/ui/separator";
import { useDiscount } from "../../hooks/useBranchSettings";
import {
  generateInvoice80mmPDF,
  generateInvoiceA4PDF,
} from "../../utils/print";
import { useStoreSettings } from "../../hooks/useStoreSettings";
import { useInvoiceTerms, useInvoiceOption } from "../../hooks/useBranchSettings";
import { generateDeliveryNote80mmPDF } from "../../utils/print/deliveryNote80mm";




type PaymentMethod = "CASH" | "CARD" | "UPI" | "WALLET";
type PaymentStatus = "PENDING" | "CREDIT" | "SUCCESS";
type InvoiceDiscountType = "PERCENT" | "AMOUNT";




export default function InvoicePage() {
  const { id: orderId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // ----------------------------------
  // AUTH
  // ----------------------------------
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";

  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const branchId = decoded?.branchId ?? null;


  // ----------------------------------
  // STATE
  // ----------------------------------
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("CASH");
  const [paymentStatus, setPaymentStatus] =
    useState<PaymentStatus>("PENDING");
  const [customerGST, setCustomerGST] = useState("");
  const [invoiceDone, setInvoiceDone] = useState(false);
  const [showQtyPopup, setShowQtyPopup] = useState(false);
  const [invoiceDiscountEnabled, setInvoiceDiscountEnabled] = useState(false);
  const [invoiceDiscountType, setInvoiceDiscountType] = useState<InvoiceDiscountType>("PERCENT");
  const [invoiceDiscountValue, setInvoiceDiscountValue] = useState<number>(0);
  const isPaymentPending = paymentStatus === "PENDING";



  const { data: taxData } = useTax(branchId, token);
  const { data: currency } = useCurrency(branchId, token);
  const { data: discount } = useDiscount(branchId, token);
  const { data: storeSettings } = useStoreSettings(branchId, token);
  const { data: invoiceTerms } = useInvoiceTerms(branchId, token);
  const { data: invoiceOption } = useInvoiceOption(branchId, token);

  const storeName = storeSettings?.storeName || "";
  const storeLogo = storeSettings?.storeLogo || "";
  const storePhone = storeSettings?.storePhone || "";
  const storeAddress = storeSettings?.storeAddress || "";
  const storeGstNumber = storeSettings?.storeGstNumber || "";
  const invoiceLayout = invoiceOption?.invoiceLayout || "80mm";
  const autoDownloadInvoice = Boolean(invoiceOption?.autoDownloadInvoice);
  const autoPrintInvoice = Boolean(invoiceOption?.autoPrintInvoice);




  const cgst = taxData?.cgstPercent ?? 0;
  const sgst = taxData?.sgstPercent ?? 0;
  const currencySymbol = currency?.currencySymbol || "₹";
  const discountEnabled = discount?.discount ?? 0;
  const discountpercent = discount?.discountPercent ?? 0;

  const TermsConditions = invoiceTerms?.invoiceTerms ?? "";
  

  // ----------------------------------
  // FETCH ORDER (SAME AS OrderView)
  // ----------------------------------
    useEffect(() => {
    api.get(`/admin/orders/${orderId}`).then((res) => {
        const o = res.data;

        setOrder({
        ...o,
        customer: o.customer
            ? {
                ...o.customer,
                address: normalizeAddr(o.customer.address),
                pickupAddress: normalizeAddr(o.customer.pickupAddress),
            }
            : null,
        });

        setLoading(false);
    });
    }, [orderId]);

    const nextInvoiceIdQuery = useQuery({
      queryKey: ["next-invoice-id", orderId],
      enabled: !!orderId,
      queryFn: async () => {
        const r = await api.get(
          `/admin/billing/invoices/next/${orderId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        return r.data;
      },
    });

    const invoiceNo = nextInvoiceIdQuery.data?.invoiceNo;

    useEffect(() => {
  if (showQtyPopup) {
    document.body.style.overflow = "hidden";
  } else {
    document.body.style.overflow = "";
  }

  return () => {
    document.body.style.overflow = "";
  };
}, [showQtyPopup]);







  // ----------------------------------
  // CALCULATIONS
  // ----------------------------------
    const totalQty = useMemo(() => {
    if (!order?.items) return 0;
    return order.items.reduce(
        (s: number, i: any) => s + Number(i.qty || 0),
        0
    );
    }, [order]);

    const subtotal = useMemo(() => {
    if (!order?.items) return 0;
    return order.items.reduce(
        (s: number, i: any) =>
        s + Number(i.price || 0) * Number(i.qty || 0),
        0
    );
    }, [order]);

    const cgstAmt = (subtotal * cgst) / 100;
    const sgstAmt = (subtotal * sgst) / 100;
    const Total = subtotal + cgstAmt + sgstAmt;

    // ----------------------------------
    // DISCOUNT CALCULATION (GLOBAL + INVOICE)
    // ----------------------------------

    // Global (Branch) Discount
    const branchDiscountAmt = discountEnabled
      ? (Total * discountpercent) / 100
      : 0;

    // Invoice-level Discount
    const invoiceDiscountAmt = useMemo(() => {
      if (!invoiceDiscountEnabled || invoiceDiscountValue <= 0) return 0;

      if (invoiceDiscountType === "PERCENT") {
        return (Total * invoiceDiscountValue) / 100;
      }

      // Flat amount (safety cap)
      return Math.min(invoiceDiscountValue, Total);
    }, [invoiceDiscountEnabled, invoiceDiscountType, invoiceDiscountValue, Total]);

    // Total Discount (both)
    const totalDiscountAmt = branchDiscountAmt + invoiceDiscountAmt;

    // Final Payable
    const grandTotal = Math.max(Total - totalDiscountAmt, 0);




  // ----------------------------------
  // MAKE INVOICE
  // ----------------------------------


  const makeInvoiceMutation = useMutation({
    mutationFn: async () => {
      if (!order?.id) throw new Error("Order not loaded");
      if (!invoiceNo) throw new Error("Invoice number not ready");

      return api.post(
        "/admin/billing/invoices",
        {
          orderId: Number(order.id),
          invoiceNo,
          paymentMethod,
          paymentStatus,
          customerGST: customerGST || undefined,
          discountType: invoiceDiscountEnabled ? invoiceDiscountType : null,
          discountValue: invoiceDiscountEnabled ? invoiceDiscountValue : null,
          discountAmount: totalDiscountAmt,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

    },

    onSuccess: (res) => {
      toast.success("Invoice generated successfully");

      // 1 Update local state
      setInvoiceDone(true);

      // 2️ Update order status locally (optional)
      setOrder((prev: any) => ({
        ...prev,
        status: "completed",
        invoiceId: res.data?.id,
      }));

      // 3️ Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ["billing-orders"] });
      queryClient.invalidateQueries({ queryKey: ["ordersList"] });
      queryClient.invalidateQueries({ queryKey: ["order", order.id] });

      // 4️ Optional: navigate after success
      // navigate(`/admin/invoices/${res.data.id}`);
    },

    onError: (err: any) => {
      toast.error(
        err?.response?.data?.error || "Failed to generate invoice"
      );
    },
  });


  function normalizeAddr(a: any): string {
  if (!a) return "";
  if (typeof a === "string") return a;
  try {
    if (a.value) return a.value;
    if (a.address) return a.address;
    return JSON.stringify(a);
  } catch {
    return "";
  }
}


//--------------------------------------
// GENERATE PDF
//-------------------------------------

const handleInvoice = async () => {
  if (!order) return;

  if (!invoiceNo) {
    toast.error("Invoice number not ready. Please wait.");
    return;
  }

  if (invoiceLayout?.toLowerCase().trim() === "80mm") {

    await handlePrint80mm();

    await new Promise((r) => setTimeout(r, 600));

    await handlePrintDeliveryNote();
  } else {
   
    await handlePrintA4();
  }
};




  const mapOrderForReceipt = () => ({
    id: order.id,
    orderCode: order.orderCode,
    createdAt: order.createdAt,
    subtotal,
    discount: totalDiscountAmt,
    grandTotal: grandTotal,
    total: Total,
    customer: {
      name: order.customer?.name,
      phone: order.customer?.phone,
      address: order.customer?.address,
      gstNumber: customerGST,
    },
    lines: order.items.map((i: any) => ({
      itemName: i.itemService?.item?.name ?? "",
      serviceName: i.itemService?.name ?? "",
      qty: i.qty,
      total: i.qty * Number(i.price),
    })),
  });

  const invoiceDate = new Date().toLocaleString();

  const handlePrint80mm = async () => {
  await generateInvoice80mmPDF(mapOrderForReceipt(), {
    currencySymbol,
    storeName,
    storeLogo,
    storePhone: storePhone
      ? String(storePhone)
      : null,
    storeAddress,
    storeGstNumber,
    invoiceDate,
    invoiceNo,
    cgstPercent: cgst,
    sgstPercent: sgst,
    TermsConditions,
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
    discount: totalDiscountAmt,
    autoDownloadInvoice,
    autoPrintInvoice,

  });
};

const handlePrintDeliveryNote = async () => {
  const itemQtyMap: Record<string, number> = {};

  order.items.forEach((i: any) => {
    const name = i.itemService?.item?.name || "Unknown Item";
    itemQtyMap[name] = (itemQtyMap[name] || 0) + Number(i.qty || 0);
  });

  const items = Object.entries(itemQtyMap).map(([itemName, qty]) => ({
    itemName,
    qty,
  }));

  await generateDeliveryNote80mmPDF(
    {
      orderCode: order.orderCode,
      invoiceNo,
      customerName: order.customer?.name,
      items,
      totalQty,
      grandTotal,
    },
    {
      storeName,
      storeLogo,
      storePhone: storePhone ? String(storePhone) : null,
      storeAddress,
      currencySymbol,
      autoDownloadInvoice,
      autoPrintInvoice,
    }
  );
};







  const handlePrintA4 = async () => {
    await generateInvoiceA4PDF(mapOrderForReceipt(), {
      currencySymbol,
      storeName,
      storeLogo,
      storePhone: storePhone ? String(storePhone) : null,
      storeAddress,
      storeGstNumber,
      invoiceNo,
      invoiceDate,
      cgstPercent: cgst,
      sgstPercent: sgst,
      TermsConditions,
      apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
      discount: totalDiscountAmt,
      autoDownloadInvoice,
      autoPrintInvoice,
    });

  }





  if (loading) return <p className="p-5">Loading…</p>;
  if (!order) return <p className="p-5">Order not found</p>;

  // ----------------------------------
  // RENDER
  // ----------------------------------
return (
        <div className="h-screen flex flex-col bg-gray-50">
          {/* ================= HEADER ================= */}
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Invoice</h1>
          </div>

          {/* ================= TOP SUMMARY ================= */}
        <div className="sticky top-0 z-20 bg-gray-50 pb-3">
          <Card className="p-5 grid grid-cols-12 gap-6">
            {/* LEFT — CUSTOMER */}
            <div className="col-span-4 space-y-1 text-sm">
              <p><b>Order:</b> <b>{order.orderCode}</b></p>
              <p><b>Name:</b> {order.customer.name}</p>
              <p><b>Phone:</b> {order.customer.phone}</p>
              <p><b>Address:</b> {normalizeAddr(order.customer.address)}</p>

              <div className="flex items-center gap-3 mt-2">
                <label className="font-semibold">GST Number</label>
                <Input
                  placeholder="Optional"
                  value={customerGST}
                  onChange={(e) => setCustomerGST(e.target.value)}
                  className="max-w-xs"
                />
              </div>
            </div>

            {/* CENTER — PAYMENT */}
            <div className="col-span-4 space-y-2 text-sm">
              <p><b>Invoice No:</b> {invoiceNo || "—"}</p>
              <p><b>Date:</b> {new Date().toLocaleDateString()}</p>

              <div>
                <label className="font-semibold">Payment Method</label>
                <select
                  className="border rounded p-1 w-full mt-1"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                >
                  <option>CASH</option>
                  <option>CARD</option>
                  <option>UPI</option>
                  <option>WALLET</option>
                </select>
              </div>

              <div>
                <label className="font-semibold">Payment Status</label>
                <select
                  className="border rounded p-1 w-full mt-1"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                >
                  <option value="PENDING">Pending</option>
                  <option value="CREDIT">Credit</option>
                  <option value="SUCCESS">Success</option>
                  <option value="FAILED">Failed</option>
                </select>
              </div>
            </div>

            {/* RIGHT — TOTAL SUMMARY */}
            <div className="col-span-4 space-y-3">



              <div className="col-span-2 rounded-md bg-gray-50 p-3 text-sm">
                <div className="flex justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Total Details
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-y-1">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="text-right">
                    {currencySymbol}{subtotal.toFixed(2)}
                  </span>

                  <span className="text-gray-600">CGST</span>
                  <span className="text-right">
                    {currencySymbol}{cgstAmt.toFixed(2)}
                  </span>

                  <span className="text-gray-600">SGST</span>
                  <span className="text-right">
                    {currencySymbol}{sgstAmt.toFixed(2)}
                  </span>

                  <Separator className="col-span-2 my-1" />

                  <span className="font-semibold text-gray-800">Total</span>
                  <span className="text-right font-semibold">
                    {currencySymbol}{Total.toFixed(2)}
                  </span>
                
             


                <Separator className="col-span-2" />

                {discountEnabled && (
                  <>
                    <span>Discount</span>
                    <span className="text-right text-red-600">
                      − {currencySymbol}{totalDiscountAmt.toFixed(2)}
                    </span>
                    <Separator className="col-span-2" />
                  </>
                )}

                <span className="font-extrabold">Grand Total</span>
                <span className="font-extrabold text-right text-green-700">
                  {currencySymbol}{grandTotal.toFixed(2)}
                </span>
                </div>
                 </div>
              </div>

            </Card>
            </div>

            {/* ================= ITEMS ================= */}
          <div className="flex-1 overflow-hidden">
            <Card className="h-full overflow-hidden">
              <div className="h-full overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-gray-100">
                    <tr>
                      <th className="p-2 text-left ">#</th>
                      <th className="p-2 text-left">Item</th>
                      <th className="p-2 text-left">Service</th>
                      <th className="p-2 text-center">Qty</th>
                      <th className="p-2 text-right">Rate</th>
                      <th className="p-2 text-right">CGST</th>
                      <th className="p-2 text-right">SGST</th>
                      <th className="p-2 text-right">Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {order.items.map((i: any, idx: number) => {
                      const base = i.qty * Number(i.price);
                      return (
                        <tr key={i.id} className="border-b">
                          <td className="p-2">{idx + 1}</td>
                          <td className="p-2">{i.itemService?.item?.name}</td>
                          <td className="p-2">{i.itemService?.name}</td>
                          <td className="p-2 text-center">{i.qty}</td>
                          <td className="p-2 text-right">
                            {currencySymbol}{i.price}
                          </td>
                          <td className="p-2 text-right">
                            {currencySymbol}{(base * cgst / 100).toFixed(2)}
                          </td>
                          <td className="p-2 text-right">
                            {currencySymbol}{(base * sgst / 100).toFixed(2)}
                          </td>
                          <td className="p-2 text-right">
                            {currencySymbol}{(base + (base * cgst / 100) + (base * sgst / 100)).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <div className="sticky bottom-0 z-20 bg-white border-t shadow-sm">
            <div className="max-w-7xl mx-auto px-6 py-3">

              {/* 3-COLUMN GRID */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-6">

                {/* ================= LEFT — DISCOUNT ================= */}
                <div className="flex items-center gap-4">
                  {!invoiceDone && (
                    <>
                      <label className="flex items-center gap-2 font-semibold text-sm">
                        <input
                          type="checkbox"
                          checked={invoiceDiscountEnabled}
                          onChange={(e) => {
                            setInvoiceDiscountEnabled(e.target.checked);
                            setInvoiceDiscountValue(0);
                          }}
                          className="accent-green-600"
                        />
                        Invoice Discount
                      </label>

                      {invoiceDiscountEnabled && (
                        <>
                          <select
                            className="border rounded px-2 py-1 text-sm"
                            value={invoiceDiscountType}
                            onChange={(e) =>
                              setInvoiceDiscountType(
                                e.target.value as InvoiceDiscountType
                              )
                            }
                          >
                            <option value="PERCENT">%</option>
                            <option value="AMOUNT">₹</option>
                          </select>

                          <Input
                            type="number"
                            className="w-24 text-right"
                            value={invoiceDiscountValue}
                            onChange={(e) =>
                              setInvoiceDiscountValue(Number(e.target.value) || 0)
                            }
                          />

                          <span className="text-sm font-semibold text-green-700 whitespace-nowrap">
                            − {currencySymbol}{invoiceDiscountAmt.toFixed(2)}
                          </span>
                        </>
                      )}
                    </>
                  )}
                </div>

                {/* ================= CENTER — TOTAL QTY ================= */}
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowQtyPopup(true)}
                    className="flex items-center gap-2 px-4 py-1 rounded-md
                              hover:bg-gray-100 transition
                              text-sm font-semibold"
                    title="View Quantity Details"
                  >
                    <span className="text-gray-600">Total Qty:</span>
                    <span className="text-lg text-green-700">
                      {totalQty}
                    </span>
                  </button>
                </div>

                {/* ================= RIGHT — ACTION BUTTONS ================= */}
                <div className="flex items-center justify-end gap-3">
                  <Button
                    variant="secondary"
                    onClick={() => navigate(-1)}
                  >
                    Back
                  </Button>

                  {!invoiceDone ? (
                    <Button
                      onClick={() => makeInvoiceMutation.mutate()}
                      disabled={makeInvoiceMutation.isPending || isPaymentPending}
                      className="font-semibold"
                      title={
                        isPaymentPending
                          ? "Complete payment before generating invoice"
                          : undefined
                      }
                    >
                      {makeInvoiceMutation.isPending
                        ? "Generating..."
                        : "Make Invoice"}
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      onClick={handleInvoice}
                    >
                      <Printer className="w-4 h-4 mr-1" />
                      Print Invoice
                    </Button>
                  )}

                </div>

              </div>
            </div>
          </div>


            {/* ================= QTY POPUP ================= */}
            {showQtyPopup && (
              <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center">
                <Card className="w-[320px] max-h-[70vh] overflow-hidden shadow-xl">
                  
                  {/* HEADER */}
                  <div className="px-4 py-3 border-b flex items-center justify-between">
                    <h3 className="font-semibold text-sm">Quantity Details</h3>
                    <button
                      onClick={() => setShowQtyPopup(false)}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      ✕
                    </button>
                  </div>

                  {/* BODY */}
                  <div className="p-4 space-y-2 overflow-y-auto">
                    {Object.entries(
                      order.items.reduce((acc: { [key: string]: number }, i: any) => {
                        const itemName =
                          i.itemService?.item?.name || "Unknown Item";

                        acc[itemName] = (acc[itemName] || 0) + Number(i.qty || 0);
                        return acc;
                      }, {})
                    ).map(([itemName, qty]) => (
                      <div
                        key={itemName}
                        className="flex justify-between text-sm border-b pb-1"
                      >
                        <span className="truncate">{itemName}</span>
                        <span className="font-semibold">{qty as number}</span>
                      </div>
                    ))}
                  </div>

                  {/* FOOTER */}
                  <div className="px-4 py-3 border-t">
                    <Button
                      className="w-full"
                      variant="secondary"
                      onClick={() => setShowQtyPopup(false)}
                    >
                      Close
                    </Button>
                  </div>

                </Card>
                
              </div>
            )}

            

          </div>
);



}






