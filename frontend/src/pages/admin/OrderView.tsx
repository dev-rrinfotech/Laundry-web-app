import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../../api";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Separator } from "../../components/ui/separator";
import { MapPin, Phone, User2 } from "lucide-react";
import { useTax } from "../../hooks/useTax";
import { useCurrency } from "../../hooks/useCurrency";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useInvoiceTerms, useInvoiceOption } from "../../hooks/useBranchSettings";
import {
  generateInvoice80mmPDF,
  generateInvoiceA4PDF,
} from "../../utils/print";
import { useStoreSettings } from "../../hooks/useStoreSettings";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../../components/ui/dropdown-menu";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../components/ui/dialog";

/* ------------------------------------------------------------------ */
/* TYPES */
/* ------------------------------------------------------------------ */

type PartialCancelItem = {
  orderItemId: number;
  reason: string;          // ⬅ mandatory
  notes?: string;  
  name?: string;
  qty: number;
  price: number;
  cancelQty: number;
};

type CancelOrderPayload = {
  orderId: number;
  reason: string;          // ⬅ mandatory
  notes?: string;          // ⬅ NEW
  items?: {
    orderItemId: number;
    cancelQty: number;
  }[];
};


/* ------------------------------------------------------------------ */
/* COMPONENT */
/* ------------------------------------------------------------------ */

export default function OrderView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const ORDER_QUERY_KEY = ["order", id];


  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [partialOpen, setPartialOpen] = useState(false);
  const [partialItems, setPartialItems] = useState<PartialCancelItem[]>([]);
  const [status, _setStatus] = useState("pending");
  const [initialPartialItems, setInitialPartialItems] = useState<PartialCancelItem[]>([]);
  const [actionTaken, setActionTaken] = useState("");
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState<string>("");
  const [cancelNotes, setCancelNotes] = useState<string>("");
  const [partialReason, setPartialReason] = useState("");
  const [partialNotes, setPartialNotes] = useState("");
  const [payNowOpen, setPayNowOpen] = useState(false);
  const [payMethod, setPayMethod] =
    useState<"CASH" | "UPI" | "CARD" | "WALLET">("CASH");
  const [settling, setSettling] = useState(false);






  const statusOptions = ["OPEN", "IN_PROGRESS", "RESOLVED"];

  const cancellationReasons = [
  { value: "CUSTOMER_REQUEST", label: "Customer Request" },
  { value: "ITEM_DAMAGED", label: "Item Damaged" },
  { value: "ITEM_LOST", label: "Item Lost" },
  { value: "SERVICE_DELAY", label: "Service Delay" },
  { value: "PAYMENT_ISSUE", label: "Payment Issue" },
  { value: "DUPLICATE_ORDER", label: "Duplicate Order" },
  { value: "OTHER", label: "Other" },
];


  


  /* ------------------------------------------------------------------ */
  /* AUTH / BRANCH CONTEXT */
  /* ------------------------------------------------------------------ */

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";

  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const branchId = decoded?.branchId ?? null;

  const { data: taxData } = useTax(branchId, token);
  const { data: currency } = useCurrency(branchId, token);
  const { data: invoiceOption } = useInvoiceOption(branchId, token);
  const { data: storeSettings } = useStoreSettings(branchId, token);

  const currencySymbol = currency?.currencySymbol || "₹";
  const storeName = storeSettings?.storeName || "";
  const storeLogo = storeSettings?.storeLogo || "";
  const storePhone = storeSettings?.storePhone || "";
  const storeAddress = storeSettings?.storeAddress || "";
  const storeGstNumber = storeSettings?.storeGstNumber || "";
  const invoiceLayout = invoiceOption?.invoiceLayout || "80mm";
  const autoDownloadInvoice = Boolean(invoiceOption?.autoDownloadInvoice);
  const autoPrintInvoice = Boolean(invoiceOption?.autoPrintInvoice);
  const { data: invoiceTerms } = useInvoiceTerms(branchId, token);

  const cgst = taxData?.cgstPercent ?? 0;
  const sgst = taxData?.sgstPercent ?? 0;

  /* ------------------------------------------------------------------ */
  /* DATA FETCH */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    api.get(`admin/orders/${id}`).then((res) => {
      const clean = normalizeOrder(res.data);

      queryClient.setQueryData(ORDER_QUERY_KEY, {
        ...clean,
        items: (clean.items || []).filter((i: any) => i.status === "active"),
      });

      setOrder({
        ...clean,
        items: (clean.items || []).filter((i: any) => i.status === "active"),
      });

      setLoading(false);
    });
  }, [id]);


  


  /* ------------------------------------------------------------------ */
  /* INIT PARTIAL CANCEL ITEMS */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    if (!order) return;

    setPartialItems(
      order.items.map((i: any) => ({
        orderItemId: Number(i.id),
        name: i.itemService?.name,
        qty: i.qty,
        price: Number(i.price),
        cancelQty: 0,
      }))
    );
  }, [order]);


const [complaints, setComplaints] = useState<any[]>([]);
const [_complaintLoading, setComplaintLoading] = useState(false);

useEffect(() => {
  if (!order?.id) return; 

  setComplaintLoading(true);

  api
    .get(`/admin/orders/${order.id}/complaints`)
    .then((res) => {
      setComplaints(res.data.data || []);
    })
    .catch(() => {
      toast.error("Failed to load complaints");
    })
    .finally(() => {
      setComplaintLoading(false);
    });
}, [order?.id]);


  /* ------------------------------------------------------------------ */
  /* MUTATIONS */
  /* ------------------------------------------------------------------ */

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      const res = await api.patch(`/admin/orders/${order.id}/status`, {
        status: newStatus,
      });
      return res.data;
    },

    onMutate: async (newStatus: string) => {
      await queryClient.cancelQueries({ queryKey: ORDER_QUERY_KEY });

      const previousOrder = queryClient.getQueryData(ORDER_QUERY_KEY);

    
      queryClient.setQueryData(ORDER_QUERY_KEY, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          status: newStatus,
          deliveryTime:
            newStatus === "delivered"
              ? new Date().toISOString()
              : old.deliveryTime,
        };
      });

      setOrder((prev: any) =>
        prev
          ? {
              ...prev,
              status: newStatus,
              deliveryTime:
                newStatus === "delivered"
                  ? new Date().toISOString()
                  : prev.deliveryTime,
            }
          : prev
      );

      return { previousOrder };
    },

    onSuccess: () => {
      toast.success("Order status updated!");
    },

    onError: (_err, _vars, context) => {
      toast.error("Failed to update order status");

  
      if (context?.previousOrder) {
        queryClient.setQueryData(ORDER_QUERY_KEY, context.previousOrder);
        setOrder(context.previousOrder as any);
      }
    },
  });


const cancelOrder = useMutation({
  mutationFn: async (payload: CancelOrderPayload) => {
    const { orderId, ...body } = payload;
    return api.patch(`/admin/orders/${orderId}/cancel`, body);
  },

  onMutate: async (payload) => {
    await queryClient.cancelQueries({ queryKey: ORDER_QUERY_KEY });

    const previousOrder = queryClient.getQueryData(ORDER_QUERY_KEY) as any;

    if (!previousOrder) return { previousOrder };


    let updatedItems = previousOrder.items.map((i: any) => ({ ...i }));

    // FULL CANCELLATION
    if (!payload.items || payload.items.length === 0) {
      const cancelled = {
        ...previousOrder,
        status: "cancelled",
        cancellationDate: new Date().toISOString(),
        items: [],
      };

      queryClient.setQueryData(ORDER_QUERY_KEY, cancelled);
      setOrder(cancelled);

      return { previousOrder };
    }

    // PARTIAL CANCELLATION (FULL REMOVE + QTY REDUCE)
    updatedItems = updatedItems
      .map((item: any) => {
        const change = payload.items!.find(
          (p) => p.orderItemId === Number(item.id)
        );

        if (!change) return item;

        // FULL REMOVE
        if (change.cancelQty === item.qty) return null;

        // QTY REDUCE
        return {
          ...item,
          qty: item.qty - change.cancelQty,
        };
      })
      .filter(Boolean);

    const totals = recalcTotals(updatedItems, cgst, sgst);

    const updatedOrder = {
      ...previousOrder,
      items: updatedItems,
      ...totals,
    };


    queryClient.setQueryData(ORDER_QUERY_KEY, updatedOrder);
    setOrder(updatedOrder);

    return { previousOrder };
  },

  onSuccess: () => {
    toast.success("Order updated successfully!");
    queryClient.invalidateQueries({ queryKey: ["ordersList"] });
  },

  onError: (_err, _vars, context) => {
    toast.error("Failed to update order");


    if (context?.previousOrder) {
      queryClient.setQueryData(ORDER_QUERY_KEY, context.previousOrder);
      setOrder(context.previousOrder as any);
    }
  },
});


  
const orderId = order?.id;

const complaintUpdateStatus = useUpdateComplaintStatus(orderId);


//---------------------------------------------------------
// ROLE BASED PATH HANDLERS
//--------------------------------------------------------

const getOrdersListPath = (role?: string) => {
  if (["admin", "superadmin"].includes(role || "")) {
    return "/admin/orders";
  }
  if (role === "staff") {
    return "/staff/orders";
  }
  return "/";
};

const getComplaintCreatePath = (role?: string, orderId?: number) => {
  if (!orderId) return "/";

  // admin & superadmin
  if (["admin", "superadmin"].includes(role || "")) {
    return `/admin/orders/${orderId}/complaint`;
  }

  // staff
  if (role === "staff") {
    return `/staff/orders/${orderId}/complaint`;
  }

  return "/";
};

const getMakeInvoicePath = (role?: string, orderId?: number) => {
  if (!orderId) return "/";

  // admin & superadmin
  if (["admin", "superadmin"].includes(role || "")) {
    return `/admin/billing/${orderId}/invoice`;
  }

  // staff
  if (role === "staff") {
    return `/staff/billing/${orderId}/invoice`;
  }

  return "/";
};



//--------------------------------------------------------------
// PRINT INVOICE
//--------------------------------------------------------------

function buildInvoiceOrder(order: any) {
  return {
    id: order.id,
    orderCode: order.orderCode,
    createdAt: order.createdAt,

    subtotal,
    total: subtotal + cgstamt + sgstamt,
    discount: order.discount ?? 0,
    grandTotal,

    customer: {
      name: order.customer?.name,
      phone: order.customer?.phone,
      gstNumber: order.customer?.gstNumber || null,
      address: normalizeAddr(order.customer?.address),
    },

    lines: order.items.map((i: any) => {
      const base = Number(i.price) * i.qty;
      const cgstVal = base * cgst / 100;
      const sgstVal = base * sgst / 100;

      return {
        itemName: i.itemService?.item?.name || "-",
        serviceName:
          i.itemService?.name ||
          i.itemService?.serviceMaster?.name ||
          "-",
        qty: i.qty,
        total: base + cgstVal + sgstVal,
      };
    }),
  };
}


function buildInvoiceOptions() {
  return {
    currencySymbol,
    storeName,
    storeLogo,
    storePhone: storePhone
      ? String(storePhone)
      : null,
    storeAddress,
    storeGstNumber,

    cgstPercent: cgst,
    sgstPercent: sgst,

    TermsConditions: invoiceTerms?.invoiceTerms || "",
    apiBaseUrl: import.meta.env.VITE_APP_API_URL,

    discount: order?.discount ?? 0,
    invoiceNo: order?.invoiceNo || order?.orderCode,
    invoiceDate: new Date().toISOString(),

    autoDownloadInvoice,
    autoPrintInvoice,
  };
}


async function handlePrintInvoice() {
  if (!order) return;

  try {
    const orderPayload = buildInvoiceOrder(order);
    const options = buildInvoiceOptions();

    if (invoiceLayout === "80mm") {
      await generateInvoice80mmPDF(orderPayload, options);
    } else {
      await generateInvoiceA4PDF(orderPayload, options); // existing A4 renderer
    }

    toast.success(`Invoice ${options.invoiceNo} processed`);

  } catch (err: any) {
    toast.error(err?.message || "Invoice generation failed");
  }
}






  /* ------------------------------------------------------------------ */
  /* HELPERS */
  /* ------------------------------------------------------------------ */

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

  function normalizeOrder(o: any) {
    if (!o) return o;
    return {
      ...o,
      customer: o.customer
        ? {
            ...o.customer,
            address: normalizeAddr(o.customer.address),
            pickupAddress: normalizeAddr(o.customer.pickupAddress),
          }
        : null,
      items: (o.items || []).map((i: any) => ({
        ...i,
        price: Number(i.price),
      })),
      logs: (o.logs || []).map((l: any) => ({
        ...l,
        notes: typeof l.notes === "object" ? normalizeAddr(l.notes) : l.notes,
      })),
    };
  }

  const getItemInfo = (orderItemId: number) => {
  const it = order.items.find(
    (o: any) => Number(o.id) === Number(orderItemId)
  );

  return {
    itemName: it?.itemService?.item?.name || "-",
    serviceName:
      it?.itemService?.name ||
      it?.itemService?.serviceMaster?.name ||
      "-",
    qty: it?.qty || 0,
  };
};


  function to2(n: number) {
    return Number(n.toFixed(2));
  }

  function recalcTotals(items: any[], cgst: number, sgst: number) {
  const subtotal = items.reduce(
    (sum, i) => sum + Number(i.price) * i.qty,
    0
  );

  const cgstamt = (subtotal * cgst) / 100;
  const sgstamt = (subtotal * sgst) / 100;

  return {
    subtotal,
    cgstamt,
    sgstamt,
    grandTotal: subtotal + cgstamt + sgstamt,
  };
}





function useUpdateComplaintStatus(orderId?: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ complaintId, status, actionTaken }: any) => {
      const res = await api.patch(
        `/admin/complaints/${complaintId}/status`,
        { status, actionTaken }
      );
      return res.data;
    },




    /* ----------------------------------
       OPTIMISTIC UI UPDATE
    ---------------------------------- */
    onSuccess: (updatedComplaint) => {
      toast.success("Complaint status updated");

     
      if (!orderId) return;

      queryClient.setQueryData(
        ["orderComplaints", orderId],
        (old: any[] | undefined) => {
          if (!old) return old;

          return old.map((c) =>
            c.id === updatedComplaint.id
              ? { ...c, status: updatedComplaint.status }
              : c
          );
        }
      );
    },

    onError: (err: any) => {
      toast.error(
        err?.response?.data?.error || "Failed to update complaint"
      );
    },
  });
}




  /* ------------------------------------------------------------------ */
  /* EARLY RETURNS */
  /* ------------------------------------------------------------------ */

  if (loading) return <p className="p-5">Loading...</p>;
  if (!order) return <p className="p-5">Order not found.</p>;

  const canPartialCancel =
  order.items.length > 1 || order.items.some((i: any) => i.qty > 1);
  

  /* ------------------------------------------------------------------ */
  /* CALCULATIONS */
  /* ------------------------------------------------------------------ */

  const totalQty = order.items.reduce((sum: number, i: any) => sum + i.qty, 0);

  const subtotal = order.items.reduce(
    (sum: number, i: any) => sum + Number(i.price) * i.qty,
    0
  );
  
  const discountAmt = Number(order.invoice?.discountAmount || 0);
  const cgstamt = (subtotal * cgst) / 100;
  const sgstamt = (subtotal * sgst) / 100;
  const Total = subtotal + cgstamt + sgstamt;
  const grandTotal = Total - discountAmt;
  

  const statusColor: Record<string, string> = {
    pending: "bg-yellow-200 text-yellow-800",
    in_process: "bg-blue-200 text-blue-800",
    ready_for_delivery: "bg-purple-200 text-purple-800",
    delivered: "bg-green-200 text-green-800",
    completed: "bg-green-200 text-green-800",
    cancelled: "bg-red-200 text-red-800",
  };


return (
    <div className="p-6 w-full space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">#{order.orderCode}</h1>

          {/*  Complaint Badge */}
          {complaints.length > 0 && (
            <Badge className="bg-red-100 text-red-700 border border-red-300">
              Complaint Raised
            </Badge>
          )}
        </div>

        {/* ORDER STATUS (unchanged logic) */}
        {order.status !== "cancelled" &&
          order.status !== "delivered" && (
            <Badge className={statusColor[order.status] || "bg-gray-200 text-gray-800"}>
              {order.status.replace(/_/g, " ").toUpperCase()}
            </Badge>
          )}
      </div>

      {complaints.length > 0 && (
      <Card className="p-3 bg-red-50 border border-red-200">
        <p className="text-sm font-semibold text-red-700 mb-1">
          Complaints for this order
        </p>

        <div className="flex flex-wrap gap-2">
          {complaints.map((c) => (
            <Badge
              key={c.id}
              variant="outline"
              className="border-red-300 text-red-700"
            >
              {c.complaintCode}
            </Badge>
          ))}
        </div>
      </Card>
    )}



      <div className="grid grid-cols-12 gap-6">
        {/* LEFT — Main Info */}
        <div className="col-span-8 space-y-6">
          {/* Customer Card */}
          <Card className="p-5 shadow-md">
            <h2 className="text-lg font-semibold mb-4">Customer Details</h2>

            <div className="space-y-2">
              <p className="flex items-center gap-2">
                <User2 className="w-4 h-4" />
                {order.customer.name}
              </p>

              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                {order.customer.phone}
              </p>

              {order.customer.email && (
                <p className="text-sm text-gray-500">{order.customer.email}</p>
              )}
            </div>
          </Card>

          {/* Address Card */}
          <Card className="p-5 shadow-md">
            <h2 className="text-lg font-semibold mb-4">Addresses</h2>

            <div className="grid grid-cols-2 gap-5">
              <div>
                <h3 className="font-medium flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Pickup Address
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  {normalizeAddr(order.customer.pickupAddress)}
                </p>
              </div>

              <div>
                <h3 className="font-medium flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Delivery Address
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  {normalizeAddr(order.customer.address)}
                </p>
              </div>
            </div>
          </Card>

          {/* Items Table */}
          <Card className="p-5 shadow-md">
            <h2 className="text-lg font-semibold mb-3">Order Items</h2>

            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="py-2 text-left">Item</th>
                  <th className="py-2 text-center">Service</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-center">Rate</th>
                  <th className="py-2 text-center">CGST</th>
                  <th className="py-2 text-center">SGST</th>
                  <th className="py-2 text-center">AMOUNT</th>
                </tr>
              </thead>

              <tbody>
                {(order?.items || []).map((item: any) => (
                  <tr key={item.id} className="border-b hover:bg-gray-50 transition">
                    
                    {/* ITEM NAME */}
                    <td className="py-2">
                      {item.itemService?.item?.name || "-"}
                    </td>

                    {/* SERVICE NAME */}
                    <td className="py-2 text-center">
                      {item.itemService?.name ||
                        item.itemService?.serviceMaster?.name ||
                        "-"}
                    </td>

                    {/* QUANTITY */}
                    <td className="py-2 text-center font-medium">
                      {item.qty}
                    </td>

                    {/* RATE */}
                    <td className="py-2 text-center">
                      {currencySymbol}{Number(item.price) * item.qty}
                    </td>

                    {(() => {
                      const base = Number(item.price) * item.qty;
                      const cgstAmt = base * cgst / 100;
                      const sgstAmt = base * sgst / 100;
                      const total = base + cgstAmt + sgstAmt;

                      return (
                        <>
                          <td className="py-2 text-center">{currencySymbol}{to2(cgstAmt)}</td>
                          <td className="py-2 text-center">{currencySymbol}{to2(sgstAmt)}</td>
                          <td className="py-2 text-center">{currencySymbol}{to2(total)}</td>
                        </>
                      );
                    })()}


                  </tr>
                ))}
              </tbody>
            </table>




            <div className="text-right font-bold text-lg mt-4">
              Total: {currencySymbol}{to2(grandTotal)}
            </div>
          </Card>
                
          {complaints.length > 0 && (
            <Card className="p-5 border border-red-200 bg-red-50/60">
              {/* HEADER */}
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-lg font-semibold text-red-700">
                  Complaint Summary
                </h2>

                <Badge className="bg-red-600 text-white">
                  {complaints.length} Complaint
                  {complaints.length > 1 ? "s" : ""}
                </Badge>
              </div>

              <Separator />

              {/* COMPLAINT LIST */}
              <div className="space-y-4 mt-4">
                {complaints.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white rounded-lg border p-4 shadow-sm"
                  >
                    {/* TOP ROW */}
                    <div className="flex justify-between items-center">
                      <Badge
                        variant="outline"
                        className="border-red-400 text-red-700"
                      >
                        {c.complaintCode}
                      </Badge>

                      <div className="flex items-center gap-2">
                        <Badge
                          className={
                            c.status === "RESOLVED"
                              ? "bg-green-100 text-green-700"
                              : c.status === "REJECTED"
                              ? "bg-gray-200 text-gray-700"
                              : "bg-yellow-100 text-yellow-700"
                          }
                        >
                          {c.status}
                        </Badge>

                        {/* STATUS DROPDOWN */}
                        {!["RESOLVED", "REJECTED"].includes(c.status) && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button size="sm" variant="outline">
                                Update Status
                              </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">
                              {statusOptions
                                .filter((s) => s !== c.status)
                                .map((s) => (
                                  <DropdownMenuItem
                                    key={s}
                                      onClick={() => {
                                      if (s === "RESOLVED") {
                                        setSelectedComplaint(c);
                                        setActionTaken("");
                                        setResolveDialogOpen(true);
                                      } else {
                                        complaintUpdateStatus.mutate({
                                          complaintId: c.id,
                                          status: s,
                                        });
                                      }
                                    }}
                                  >
                                    {s.replace(/_/g, " ")}
                                  
                                   
                                  </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </div>

                    {/* META */}
                    <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
                      <p>
                        <b>Scope:</b>{" "}
                        {c.scope === "ITEM" ? "Item-level" : "Order-level"}
                      </p>

                      <p>
                        <b>Priority:</b>{" "}
                        <span
                          className={
                            c.priority === "HIGH"
                              ? "text-red-600 font-semibold"
                              : ""
                          }
                        >
                          {c.priority}
                        </span>
                      </p>

                      <p>
                        <b>Type:</b> {c.type.replace(/_/g, " ")}
                      </p>

                      <p>
                        <b>Created:</b>{" "}
                        {new Date(c.createdAt).toLocaleString()}
                      </p>
                    </div>

                    {/* ITEM DETAILS */}
                    {c.scope === "ITEM" && c.items?.length > 0 && (
                      <div className="mt-3">
                        <p className="font-semibold text-sm mb-1">
                          Affected Items
                        </p>

                        <ul className="list-disc list-inside text-sm text-gray-700">
                          {c.items.map((it: any, idx: number) => (
                            <li key={idx}>
                              {it.orderItem.itemService.item?.name} –{" "}
                              {it.orderItem.itemService.name ||
                                it.orderItem.itemService.serviceMaster?.name}{" "}
                              (Qty: {it.affectedQty})
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* DESCRIPTION */}
                    <div className="mt-3 text-sm text-gray-700">
                      <b>Description:</b> {c.description}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
          <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Resolve Complaint</DialogTitle>
            </DialogHeader>

            <div className="space-y-3">
              <p className="text-sm text-gray-600">
                Please describe the action taken to resolve this complaint.
              </p>

              <textarea
                className="w-full border rounded p-2 text-sm"
                rows={4}
                placeholder="Action taken (mandatory)"
                value={actionTaken}
                onChange={(e) => setActionTaken(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                variant="secondary"
                onClick={() => setResolveDialogOpen(false)}
              >
                Cancel
              </Button>

              <Button
                variant="destructive"
                disabled={!actionTaken.trim()}
                onClick={() => {
                  complaintUpdateStatus.mutate({
                    complaintId: selectedComplaint.id,
                    status: "RESOLVED",
                    actionTaken,
                  });
                  setResolveDialogOpen(false);
                }}
              >
                Resolve Complaint
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>


        </div>

        {/* RIGHT — Summary */}
        <div className="col-span-4">
          <Card className="p-5 shadow-lg sticky top-5">
            <h2 className="text-lg font-semibold mb-4">Order Summary</h2>

            <div className="space-y-3">

              {/* Status Dropdown */}
              
              <p className="flex justify-between items-center gap-2">
                <b>Status:</b>

                {order.status === "cancelled" ? (
                  <span className="px-3 py-1 rounded bg-red-100 text-red-700 text-sm font-semibold">
                    Cancelled
                  </span>
                ) : order.status === "delivered" ? (
                  <span className="px-3 py-1 rounded bg-green-100 text-green-700 text-sm font-semibold">
                    Delivered
                  </span>
                ) : (
                  <select
                    className="border p-2 rounded text-sm"
                    value={order.status}
                    onChange={(e) => updateStatusMutation.mutate(e.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="in_process">In Process</option>
                    <option value="ready_for_delivery">Ready for Delivery</option>
                  </select>
                )}
              </p>

              {order.paymentStatus === "SUCCESS" && order.payments?.length > 0 && (
                <p>
                  <b>Payment Method:</b>{" "}
                  {order.payments
                    .map((p: any) => p.paymentMethod)
                    .join(", ")}
                </p>
              )}



              {order.status !== "cancelled" && (
                <div className="flex items-center justify-between gap-2">
                  <p>
                    <b>Payment Status:</b>{" "}
                    <span
                      className={
                        order.paymentStatus === "SUCCESS"
                          ? "text-green-600 font-semibold"
                          : order.paymentStatus === "CREDIT"
                          ? "text-orange-600 font-semibold"
                          : "text-gray-500"
                      }
                    >
                      {order.paymentStatus}
                    </span>
                  </p>

                  {order.paymentStatus === "CREDIT" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-orange-500 text-orange-600"
                      onClick={() => setPayNowOpen(true)}
                    >
                      Pay Now
                    </Button>
                  )}
                </div>
              )}


              <p>
                <b>Order Created:</b>{" "}
                {new Date(order.createdAt).toLocaleString()}
              </p>

              {/* Delivery time only */}
              {order.status !== "cancelled" && (
              <p>
                <b>Delivery Time:</b>{" "}
                {order.deliveryTime
                  ? new Date(order.deliveryTime).toLocaleString()
                  : (status === "delivered" ? "Updating..." : "—")}
              </p>
               )}

              {order.status === "cancelled" && (
                <p>
                  <b>Cancelled At:</b>{" "}
                  {order.cancellationDate
                    ? new Date(order.cancellationDate).toLocaleString()
                    : "—"}
                </p>
                
              )}
              {order.status === "cancelled" && (
                <p>
                  <b>Cancelled Reason:</b>{" "}
                  {order.cancellationReason}
                </p>
                
              )}

              {order.status === "delivered" && (
                <p>
                  <b>Invoice No:</b>{" "}
                  {order.invoice?.invoiceNo}
                </p>
                
              )}


              <Separator />

              {/* Summary values */}
              <p><b>Total Qty:</b> {totalQty}</p>
              <p><b>Subtotal:</b> {currencySymbol}{subtotal.toFixed(2)}</p>
              <p><b>CGST:</b> {currencySymbol}{cgstamt.toFixed(2)}</p>
              <p><b>SGST:</b> {currencySymbol}{sgstamt.toFixed(2)}</p>
              <p><b>Discount:</b> {currencySymbol}{discountAmt.toFixed(2)}</p>

              <h3 className="font-semibold text-base mt-2">Grand Total</h3>
              <p className="text-2xl font-bold text-blue-600">
                {currencySymbol}{grandTotal.toFixed(2)}
              </p>

              {/* Invoice Button Logic */}
              {order.status === "ready_for_delivery" ? (
                <Button
                  className="w-full mt-4 bg-green-600 hover:bg-green-700"
                  onClick={() => navigate(getMakeInvoicePath(decoded?.role, order.id))}
                >
                  Make Invoice
                </Button>
              ) : order.status === "delivered" ? (
                <Button
                  className="w-full mt-4 bg-blue-600 hover:bg-blue-700"
                  onClick={handlePrintInvoice}
                >
                  Print Invoice
                </Button>
              ) : (
                <Button className="w-full mt-4" disabled>
                  Make Invoice
                </Button>
              )}


              {/* ================= ACTION BUTTONS ================= */}
              <div className="flex justify-between items-center mt-4 gap-3">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(getOrdersListPath(decoded?.role))}
                >
                  Back
                </Button>

                { decoded?.role !== "staff" &&
                  order.status !== "cancelled" &&
                  order.status !== "in_process" && 
                  order.status !== "ready_for_delivery" && 
                  order.status !== "delivered" && (

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="destructive">
                        Cancel Options
                      </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">
                      {/* FULL CANCELLATION */}
                      <DropdownMenuItem
                        onSelect={(e) => {
                          e.preventDefault(); 
                          setCancelReason("");
                          setCancelNotes("");
                          setCancelOpen(true);
                        }}
                      >
                        Full Cancellation
                      </DropdownMenuItem>

                      {/* PARTIAL CANCELLATION */}
                      {canPartialCancel && (
                        <DropdownMenuItem
                          onSelect={(e) => {
                            e.preventDefault();
                            setInitialPartialItems(
                              JSON.parse(JSON.stringify(partialItems))
                            );
                            setPartialOpen(true);
                          }}
                        >
                          Partial Cancellation
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}


                {order.status === "delivered" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="border-orange-500 text-orange-600"
                  onClick={() =>
                    navigate(getComplaintCreatePath(decoded?.role, order.id))
                  }
                >
                  Create Complaint
                </Button>
                )}
              </div>

              {/* ================= PAY NOW MODAL ================= */}

              {payNowOpen && (
              <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
                <Card className="p-6 w-full max-w-lg space-y-4 shadow-xl rounded-2xl">
                  <h3 className="text-lg font-semibold">Settle Payment</h3>

                  {/* ORDER SUMMARY */}
                  <div className="border rounded-lg p-4 bg-gray-50 space-y-1">
                    <p className="text-sm">
                      <b>Order:</b> {order.orderCode}
                    </p>
                    <p className="text-sm">
                      <b>Amount:</b>{" "}
                      <span className="font-semibold text-green-600">
                        {currencySymbol}{grandTotal.toFixed(2)}
                      </span>
                    </p>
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
                      disabled={settling}
                      onClick={async () => {
                        if (settling) return;

                        try {
                          setSettling(true);

                          await api.post("/admin/payments/settle", {
                            orderIds: [order.id], 
                            method: payMethod,
                          });

                          toast.success("Payment settled successfully");
                          setPayNowOpen(false);

                          queryClient.invalidateQueries({
                            queryKey: ["ordersList", branchId],
                          });
                          queryClient.invalidateQueries({
                            queryKey: ["order", order.id],
                          });
                        } catch (err: any) {
                          toast.error(
                            err?.response?.data?.error ||
                            "Failed to settle payment"
                          );
                        } finally {
                          setSettling(false);
                        }
                      }}
                    >
                      {settling ? "Processing..." : "Confirm Payment"}
                    </Button>

                    <Button
                      variant="secondary"
                      onClick={() => setPayNowOpen(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </Card>
              </div>
            )}


              {/* ================= PARTIAL CANCEL MODAL ================= */}

              <Dialog
                open={partialOpen}
                onOpenChange={(open) => {
                  if (!open) {
                    
                    setPartialItems(initialPartialItems);
                  }
                  setPartialOpen(open);
                }}
              >
                <DialogContent className="max-w-3xl">
                  <DialogHeader>
                    <DialogTitle className="text-orange-600">
                      Partial Cancellation
                    </DialogTitle>
                  </DialogHeader>

                  {/* TABLE */}
                  <div className="max-h-[350px] overflow-y-auto border rounded">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 text-left">#</th>
                          <th className="px-3 py-2 text-left">Item</th>
                          <th className="px-3 py-2 text-left">Service</th>
                          <th className="px-3 py-2 text-center">Remaining Qty</th>
                          <th className="px-3 py-2 text-center">Reduce</th>
                          <th className="px-3 py-2 text-center">Remove / Undo</th>
                        </tr>
                      </thead>

                      <tbody>
                        {partialItems.map((item, idx) => {
                          const fullyRemoved = item.cancelQty === item.qty;
                          const remainingQty = item.qty - item.cancelQty;
                          const info = getItemInfo(item.orderItemId);

                          return (
                            <tr
                              key={item.orderItemId}
                              className={`border-t transition ${
                                fullyRemoved ? "bg-red-50 text-red-700" : ""
                              }`}
                            >
                              {/* S.NO */}
                              <td className="px-3 py-2">{idx + 1}</td>

                              {/* ITEM */}
                              <td className="px-3 py-2 font-medium">
                                {info.itemName}
                                {fullyRemoved && (
                                  <span className="ml-2 text-xs font-semibold">(Removed)</span>
                                )}
                              </td>

                              {/* SERVICE */}
                              <td className="px-3 py-2">{info.serviceName}</td>

                              {/* REMAINING QTY */}
                              <td className="px-3 py-2 text-center font-semibold">
                                {remainingQty}
                                {item.cancelQty > 0 && (
                                  <div className="text-xs text-gray-500">
                                    (was {item.qty})
                                  </div>
                                )}
                              </td>

                              {/* REDUCE QTY */}
                              <td className="px-3 py-2 text-center">
                                {!fullyRemoved && item.qty > 1 ? (
                                  <div className="flex justify-center items-center gap-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        if (item.cancelQty < item.qty - 1) {
                                          const copy = [...partialItems];
                                          copy[idx].cancelQty += 1;
                                          setPartialItems(copy);
                                        }
                                      }}
                                    >
                                      −
                                    </Button>
                                    <span className="w-5 text-center">
                                      {item.cancelQty}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-gray-400">—</span>
                                )}
                              </td>

                              {/* REMOVE / UNDO */}
                              <td className="px-3 py-2 text-center">
                                {item.cancelQty > 0 ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-blue-600"
                                    onClick={() => {
                                      const copy = [...partialItems];
                                      copy[idx].cancelQty = 0; 
                                      setPartialItems(copy);
                                    }}
                                  >
                                    Undo
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => {
                                      const copy = [...partialItems];
                                      copy[idx].cancelQty = item.qty; 
                                      setPartialItems(copy);
                                    }}
                                  >
                                    ✕
                                  </Button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* ================= PARTIAL CANCEL REASON ================= */}
                    <div className="mt-4 space-y-4 border-t pt-4">

                      {/* REASON */}
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          Cancellation Reason <span className="text-red-600">*</span>
                        </label>
                        <select
                          className="w-full border rounded p-2 text-sm"
                          value={partialReason}
                          onChange={(e) => setPartialReason(e.target.value)}
                        >
                          <option value="">Select reason</option>
                          {cancellationReasons.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* NOTES */}
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          Notes (optional)
                        </label>
                        <textarea
                          className="w-full border rounded p-2 text-sm"
                          rows={3}
                          placeholder="Additional details (optional)"
                          value={partialNotes}
                          onChange={(e) => setPartialNotes(e.target.value)}
                        />
                      </div>

                    </div>

                  {/* FOOTER */}
                  <DialogFooter className="mt-4">
  

                    <Button
                      variant="secondary"
                      onClick={() => setPartialOpen(false)}
                    >
                      Cancel
                    </Button>

                    <Button
                      variant="destructive"
                      disabled={
                        !partialItems.some(i => i.cancelQty > 0) || !partialReason
                      }
                      onClick={() => {
                        const reduced = partialItems.filter(
                          i => i.cancelQty > 0 && i.cancelQty < i.qty
                        );
                        const removed = partialItems.filter(i => i.cancelQty === i.qty);

                        const summary = [
                          removed.length
                            ? `Removed Items:\n${removed
                                .map((i) => {
                                  const info = getItemInfo(i.orderItemId);
                                  return `• ${info.itemName} (${info.serviceName})`;
                                })
                                .join("\n")}`
                            : "",
                          reduced.length
                            ? `Reduced Qty:\n${reduced
                                .map((i) => {
                                  const info = getItemInfo(i.orderItemId);
                                  return `• ${info.itemName} (${info.serviceName}) — -${i.cancelQty}`;
                                })
                                .join("\n")}`
                            : "",
                        ]
                          .filter(Boolean)
                          .join("\n\n");

                        if (
                          !confirm(
                            `Confirm Partial Cancellation?\n\nReason: ${partialReason}\n\n${summary}`
                          )
                        ) {
                          return;
                        }

                        cancelOrder.mutate({
                          orderId: order.id,
                          items: partialItems
                            .filter(i => i.cancelQty > 0)
                            .map(i => ({
                              orderItemId: i.orderItemId,
                              cancelQty: i.cancelQty,
                            })),
                          reason: partialReason,
                          notes: partialNotes || undefined,
                        });

                        setPartialOpen(false);
                      }}
                    >
                      Confirm Partial Cancel
                    </Button>

                  </DialogFooter>
                </DialogContent>
              </Dialog>


              {/*FULL CANCELL*/}
              <Dialog
                open={cancelOpen}
                onOpenChange={(open) => {
                  setCancelOpen(open);
                  if (!open) {
                    setCancelReason("");
                    setCancelNotes("");
                  }
                }}
              >
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle className="text-red-600">
                      Cancel Order #{order.orderCode}
                    </DialogTitle>
                  </DialogHeader>

                  {/* BODY */}
                  <div className="space-y-4">
                    {/* WARNING */}
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      This action will <b>fully cancel</b> the order and cannot be undone.
                    </div>

                    {/* REASON */}
                    <div>
                      <label className="block font-medium mb-1">
                        Cancellation Reason <span className="text-red-500">*</span>
                      </label>
                      <select
                        className="w-full border rounded p-2"
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                      >
                        <option value="">Select reason</option>
                        {cancellationReasons.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* NOTES */}
                    <div>
                      <label className="block font-medium mb-1">Notes</label>
                      <textarea
                        className="w-full border rounded p-2"
                        rows={3}
                        placeholder="Additional details (optional)"
                        value={cancelNotes}
                        onChange={(e) => setCancelNotes(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* FOOTER */}
                  <DialogFooter className="mt-4">
                    <Button
                      variant="secondary"
                      onClick={() => setCancelOpen(false)}
                    >
                      Close
                    </Button>

                    <Button
                      variant="destructive"
                      disabled={!cancelReason}
                      onClick={() => {
                        if (
                          !confirm(
                            `Confirm FULL cancellation?\n\nReason: ${cancelReason.replace(
                              /_/g,
                              " "
                            )}`
                          )
                        )
                          return;

                        cancelOrder.mutate({
                          orderId: order.id,
                          reason: cancelReason,
                          notes: cancelNotes || undefined,
                        });

                        setCancelOpen(false);
                      }}
                    >
                      Confirm Cancellation
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

            </div>
          </Card>
          
        </div>


        
      </div>
    </div>

    
  );
}
