// -------------------------------------------------------------
// OrderCreate.tsx — Final Production Version (ZERO TS ERRORS)
// -------------------------------------------------------------
import { useMemo, useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "../../api";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { useCurrency } from "../../hooks/useCurrency";
import { useTax } from "../../hooks/useTax";
import { useMinOrderAmt, useReceiptOption } from "../../hooks/useBranchSettings";
import { useStoreSettings } from "../../hooks/useStoreSettings";
import { useInvoiceTerms, useInvoiceOption } from "../../hooks/useBranchSettings";
import toast from "react-hot-toast";
import QRCode from "qrcode";
import {
  PlusCircle,
  X,
  ChevronDown,
  Minus,
  Plus,
  Edit2,
} from "lucide-react";
import { resolveIconPath } from "../../utils/resolveIconPath";
import { useNavigate } from "react-router-dom";
import "../../pdf-isolation.css";


// -------------------------------------------------------------
// TYPES
// -------------------------------------------------------------
type Customer = {
  id: number;
  name: string;
  phone: string;
  secondaryPhone?: string | null;
  email?: string | null;
  address?: any;
  pickupAddress?: any;
};

type ItemType = {
  id: number;
  name: string;
  iconPath?: string | null;
};

type ServiceType = {
  id: number;
  name: string;
  basePrice: number | string;
  iconPath?: string | null;
};

type OrderLine = {
  id: string;
  itemId: number;
  itemName: string;
  itemServiceId: number;
  serviceName: string;
  qty: number;
  price: number;
  total: number;
};



// -------------------------------------------------------------
// HELPERS
// -------------------------------------------------------------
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


function toNumber(v: any): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  }
  try {
    return Number(v.toString());
  } catch {
    return 0;
  }
}

function formatAmount(n: any): string {
  return toNumber(n).toFixed(2);
}

// -------------------------------------------------------------
// MAIN COMPONENT
// -------------------------------------------------------------
export default function OrderCreate() {

  const navigate = useNavigate();

  // Decode token
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";
  let decoded: any = null;

  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const branchId = decoded?.branchId ?? null;
  const storeId = decoded?.storeId ?? null;

  // -------------------------------------------------------------
  // STATE
  // -------------------------------------------------------------
  const [customerSearch, setCustomerSearch] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] =
    useState<boolean>(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null
  );
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showCustomerViewModal, setShowCustomerViewModal] = useState(false);
  




  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [serviceSearch, setServiceSearch] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const servicesModalOpen = Boolean(selectedItemId);
  const { data: currency } = useCurrency(branchId, token);
  const { data: taxData } = useTax(branchId, token);
  const { data: minimumOrderAmount } = useMinOrderAmt(branchId, token);
  const { data: storeSettings } = useStoreSettings(branchId, token);
  const { data: invoiceTerms } = useInvoiceTerms(branchId, token);
  const { data: branchSettings } = useReceiptOption(branchId, token);
  const { data: invoiceOption } = useInvoiceOption(branchId, token);

  const storeName = storeSettings?.storeName || "";
  const storeLogo = storeSettings?.storeLogo || "";
  const storePhone = storeSettings?.storePhone || "";
  const storeAddress = storeSettings?.storeAddress || "";

  const receiptEnable = Boolean(branchSettings?.receiptEnabled);
  const autoDownloadReceipt = Boolean(branchSettings?.autoDownloadReceipt);
  const autoPrintReceipt = Boolean(branchSettings?.autoPrintReceipt);

  const invoiceLayout = invoiceOption?.invoiceLayout || "80mm";


  const cgst = taxData?.cgstPercent ?? 0;
  const sgst = taxData?.sgstPercent ?? 0;
  const minOrderAmt = minimumOrderAmount?.minimumOrderAmount ?? 0;

  const TermsConditions = invoiceTerms?.invoiceTerms ?? "";


  const [orderLines, setOrderLines] = useState<OrderLine[]>([]);
  const receiptTriggeredRef = useRef(false);
  const [customerForm, setCustomerForm] = useState({
    name: "",
    phone: "",
    secondaryPhone: "",
    email: "",
    address: "",
    pickupAddress: "",
  });

  // -------------------------------------------------------------
  // FETCH NEXT ORDER ID
  // -------------------------------------------------------------
  const nextOrderIdQuery = useQuery({
    queryKey: ["next-order-id", branchId, storeId],
    queryFn: async () => {
      const r = await api.get("/admin/orders-create/next-id", {
        params: { branchId, storeId },
        headers: { Authorization: `Bearer ${token}` },
      });
      return r.data;
    },
  });

  // -------------------------------------------------------------
  // FETCH ITEMS
  // -------------------------------------------------------------
  const itemsQuery = useQuery({
    queryKey: ["items", branchId],
    queryFn: async () => {
      const r = await api.get("/admin/orders-create/items", {
        params: { branchId },
        headers: { Authorization: `Bearer ${token}` },
      });

      return (r.data || []).map((i: any) => ({
        id: Number(i.id),
        name: i.name,
        iconPath: i.iconPath || null,
      })) as ItemType[];
    },
  });

  // -------------------------------------------------------------
  // FETCH SERVICES FOR SELECTED ITEM
  // -------------------------------------------------------------
  const servicesQuery = useQuery({
    queryKey: ["item-services", selectedItemId],
    enabled: !!selectedItemId,
    queryFn: async () => {
      if (!selectedItemId) return [] as ServiceType[];

      const r = await api.get("/admin/orders-create/itemservices", {
        params: { itemId: selectedItemId },
        headers: { Authorization: `Bearer ${token}` },
      });

      return (r.data || []).map((s: any) => ({
        id: Number(s.id),
        name: s.name,
        basePrice: toNumber(s.basePrice),
        iconPath: s.iconPath || null,
      }));
    },
  });

  // -------------------------------------------------------------
  // CUSTOMER SEARCH
  // -------------------------------------------------------------
  const customersQuery = useQuery<Customer[]>({
    queryKey: ["customers", customerSearch],
    enabled: customerSearch.trim().length >= 2,
    queryFn: async () => {
      const r = await api.get("/customers", {
        params: { search: customerSearch.trim() },
        headers: { Authorization: `Bearer ${token}` },
      });

      return (r.data || []).map((c: any) => ({
        ...c,
        address: normalizeAddr(c.address),
        pickupAddress: normalizeAddr(c.pickupAddress),
      }));
    },
  });


  // -------------------------------------------------------------
  // TOTALS
  // -------------------------------------------------------------
  const subtotal = useMemo(
    () => orderLines.reduce((sum, l) => sum + toNumber(l.total), 0),
    [orderLines]
  );
  const cgstamt = (subtotal * cgst) / 100;
  const sgstamt = (subtotal * sgst) / 100;
  const grandTotal = subtotal + cgstamt + sgstamt;
  const totalQty = orderLines.reduce((sum, l) => sum + l.qty, 0);

  // -------------------------------------------------------------
  // ICON RESOLVER
  // -------------------------------------------------------------
  function getIconURL(iconPath: any, fallback: string): string {
    if (!iconPath) return `/icons/${fallback}.png`;
    if (typeof iconPath === "string") return `/icons/${iconPath}.png`;
    if (iconPath.type === "default") return `/icons/${iconPath.value}.png`;
    if (iconPath.type === "upload")
      return resolveIconPath(iconPath.value) || `/icons/${fallback}.png`;
    return `/icons/${fallback}.png`;
  }

  // -------------------------------------------------------------
  // ORDER LINE OPERATIONS
  // -------------------------------------------------------------
  function addServiceToOrder(svc: ServiceType) {
    if (!selectedItemId) return;

    const item = itemsQuery.data?.find((i) => i.id === selectedItemId);
    if (!item) return;

    const existing = orderLines.find(
      (l) => l.itemId === selectedItemId && l.itemServiceId === svc.id
    );

    if (existing) {
      updateQty(existing.id, existing.qty + 1);
      return;
    }

    const lineId = `${selectedItemId}-${svc.id}-${Date.now().toString(36)}`;
    const price = toNumber(svc.basePrice);

    setOrderLines((prev) => [
      ...prev,
      {
        id: lineId,
        itemId: selectedItemId,
        itemName: item.name,
        itemServiceId: svc.id,
        serviceName: svc.name,
        qty: 1,
        price,
        total: price,
      },
    ]);
  }

  function updateQty(lineId: string, qty: number) {
    if (qty < 1) qty = 1;

    setOrderLines((prev) =>
      prev.map((l) =>
        l.id === lineId
          ? { ...l, qty, total: qty * l.price }
          : l
      )
    );
  }

  function removeLine(lineId: string) {
    setOrderLines((prev) => prev.filter((l) => l.id !== lineId));
  }

  function resetOrder() {
    setSelectedCustomer(null);
    setOrderLines([]);
    setCustomerSearch("");
  }

  function isItemSelected(itemId: number) {
  return orderLines.some(l => l.itemId === itemId);
}

function isServiceSelected(itemId: number, serviceId: number) {
  return orderLines.some(l => l.itemId === itemId && l.itemServiceId === serviceId);
}

  // -------------------------------------------------------------
  // CREATE ORDER MUTATION
  // -------------------------------------------------------------
  const createOrderMutation = useMutation({
    mutationFn: async () => {
  
      if (grandTotal < minOrderAmt) {
        throw new Error(
          `Minimum order amount is ₹${minOrderAmt}. Your total is ₹${grandTotal}.`
        );
      }

      const body = {
        branchId,
        storeId,
        customerId: selectedCustomer?.id,
        items: orderLines.map((l) => ({
          itemServiceId: l.itemServiceId,
          qty: l.qty,
          price: l.price,
        })),
      };

      const r = await api.post("/admin/orders-create", body, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return r.data;
    },

onSuccess: async (res) => {
  const order = res.order; 

  toast.success(`Order created successfully: ${order.orderCode}`);

 
  const receiptOrder = {
    id: (nextOrderIdQuery.data?.orderId),
    createdAt: order.createdAt,
    customer: selectedCustomer,
    lines: orderLines,
    subtotal,
    cgst: cgstamt,
    sgst: sgstamt,
    total: Number(order.total),
  };

  await triggerReceipt(receiptOrder);

  resetOrder();

    setTimeout(() => {
    navigate(getOrdersListPath(decoded?.role));
  }, 500);
},


    onError: (err: any) => {
      toast.error(err.message || err.response?.data?.error || "Failed to create order");
    },
  });


  const getOrdersListPath = (role?: string) => {
  if (["admin", "superadmin"].includes(role || "")) {
    return "/admin/orders";
  }
  if (role === "staff") {
    return "/staff/orders";
  }
  return "/";
};


  // -------------------------------------------------------------
  // CUSTOMER SAVE
  // -------------------------------------------------------------
  async function saveCustomer() {
    if (!customerForm.name || !customerForm.phone) {
      toast.error("Name and phone are required");
      return;
    }

    const payload = {
      name: customerForm.name,
      phone: customerForm.phone,
      secondaryPhone: customerForm.secondaryPhone || null,
      email: customerForm.email || null,
      address: { value: customerForm.address },
      pickupAddress: { value: customerForm.pickupAddress },
    };

    let response;

    // -----------------------------
    // UPDATE CUSTOMER
    // -----------------------------
    if (selectedCustomer?.id) {
      try {
        response = await api.put(`/customers/${selectedCustomer.id}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });

        toast.success("Customer updated successfully");
      } catch (err: any) {
        toast.error(err.response?.data?.error || "Failed to update customer");
        return;
      }
    }

    // -----------------------------
    // CREATE CUSTOMER
    // -----------------------------
    else {
      try {
        response = await api.post("/customers", payload, {
          headers: { Authorization: `Bearer ${token}` },
        });

        toast.success("Customer created successfully");
      } catch (err: any) {
        toast.error(err.response?.data?.error || "Failed to create customer");
        return;
      }
    }

    const saved = response.data;

    setSelectedCustomer({
      ...saved,
      address: normalizeAddr(saved.address),
      pickupAddress: normalizeAddr(saved.pickupAddress),
    });

    setShowCustomerModal(false);
  }

function absoluteLogoUrl(path: string | null): string | null {
  if (!path) return null;

  const resolved = resolveIconPath(path);  
  if (!resolved) return null;

  // Case 1: Already a full URL → return as-is
  if (resolved.startsWith("http://") || resolved.startsWith("https://")) {
    return resolved;
  }

  // Case 2: Avoid double prefix (path might contain domain accidentally)
  if (resolved.includes("localhost:4000")) {
    return resolved;
  }

  // Case 3: Relative path → prepend backend server origin
  return `${import.meta.env.VITE_APP_API_URL}${resolved.startsWith("/") ? "" : "/"}${resolved}`;
}



  // -------------------------------------------------------------
  // PDF GENERATOR
  // -------------------------------------------------------------

console.log("RECEIPT SETTINGS", {
  receiptEnable,
  autoDownloadReceipt,
  autoPrintReceipt,
});

async function triggerReceipt(order: any) {
  if (!branchSettings) return;
  if (invoiceLayout === "A4") return;
  if (!receiptEnable) return;
  if (receiptTriggeredRef.current) return;

  receiptTriggeredRef.current = true;

  try {
    const qrDataUrl = await QRCode.toDataURL(order.id.toString());
    const receiptHtml = generateReceiptHtml(order, qrDataUrl);

    const tasks: Promise<void>[] = [];

    if (autoDownloadReceipt) {
      tasks.push(generateAndDownloadPDF(receiptHtml, order.id));
    }

    if (autoPrintReceipt) {
      tasks.push(sendToPrinter(receiptHtml, order.id));
    }


    if (tasks.length) {
      await Promise.all(tasks);
    }
  } finally {
    
    receiptTriggeredRef.current = false;
  }
}



async function sendToPrinter(
  receiptHtml: string,
  orderId: number
): Promise<void> {
  try {

  //  Wrap HTML
  const html = `
    <html>
      <body style="margin:0;width:226px">
        <div id="receipt-root">
          ${receiptHtml}
        </div>
      </body>
    </html>
  `;

  // 2️ Hidden iframe
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.left = "-9999px";
  iframe.style.width = "226px";
  iframe.srcdoc = html;
  document.body.appendChild(iframe);

  await new Promise((r) => (iframe.onload = () => r(null)));

  const el = iframe.contentDocument?.getElementById("receipt-root");
  if (!el) return;

  // 3️ Canvas
  const canvas = await html2canvas(el, {
    scale: 2,
    width: 226,
    backgroundColor: "#fff",
    useCORS: true,
  });

  // 4️ Convert to BASE64 PNG
  const base64 = canvas
    .toDataURL("image/png")
    .replace(/^data:image\/png;base64,/, "");

  document.body.removeChild(iframe);

  // 5️ Send to backend printer
  await api.post(
       "/print/print-order",
      { imageBase64: base64 },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    //  FIXED toast (template literal)
    toast.success(`Receipt #${orderId} sent to printer`);

  } catch (err: any) {
    console.error("Print error:", err);

    //  Better error message handling
    const message =
      err?.response?.data?.error ||
      err?.message ||
      "Printer not reachable";

    toast.error(`Receipt #${orderId} print failed: ${message}`);
  }
}



async function generateAndDownloadPDF(
  receiptHtml: string,
  orderId: number
): Promise<void> {
  const html = `
    <html>
      <body style="
        margin:0;
        padding:0;
        width:226px;
        min-width:226px;
        max-width:226px;
      ">
        <div id="receipt-root">
          ${receiptHtml}
        </div>
      </body>
    </html>
  `;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.left = "-9999px";
  iframe.style.width = "226px";
  iframe.style.border = "none";
  iframe.srcdoc = html;
  document.body.appendChild(iframe);

 
  await new Promise<void>((resolve) => {
    iframe.onload = () => resolve();
  });

  const doc = iframe.contentDocument;
  if (!doc) return;


  const images = Array.from(doc.images);
  await Promise.all(
    images.map(
      (img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((res) => {
              img.onload = img.onerror = () => res(null);
            })
    )
  );

  const receipt = doc.getElementById("receipt-root");
  if (!receipt) return;

  const canvas = await html2canvas(receipt, {
    scale: 2,
    width: 226,
    windowWidth: 226,
    useCORS: true,
    backgroundColor: "#fff",
  });

  const pdf = new jsPDF({
    unit: "pt",
    format: [226, canvas.height * (226 / canvas.width)],
  });

  pdf.addImage(
    canvas.toDataURL("image/png"),
    "PNG",
    0,
    0,
    226,
    canvas.height * (226 / canvas.width)
  );

  pdf.save(`order_${orderId}.pdf`);

  document.body.removeChild(iframe);
}







function generateReceiptHtml(
  order: any,
  qrDataUrl: string
): string {
  const totalQty = order.lines.reduce((n: number, l: any) => n + l.qty, 0);
  const currencySymbol = currency?.currencySymbol || "₹";

  return `
  <div style="
    width:226px;
    min-width:226px;
    max-width:226px;
    margin:0;
    padding:4px 4px;
    font-family:Arial, sans-serif;
    font-size:11px;
    line-height:13px;
    color:#000;
    box-sizing:border-box;
  ">

    <!-- HEADER -->
    <div style="text-align:center; margin-bottom:6px;">
      ${storeLogo ? `<img src="${absoluteLogoUrl(storeLogo)}" style="width:58px; margin-bottom:3px;" />` : ""}
      <div style="font-size:14px; font-weight:bold; margin-bottom:2px;">${storeName}</div>
      ${storeAddress ? `<div style="font-size:10px; margin-bottom:1px;">${storeAddress}</div>` : ""}
      ${storePhone ? `<div style="font-size:10px;">📞 ${storePhone}</div>` : ""}
    </div>

    <div style="border-top:2px solid #000; margin:6px 0;"></div>

    <div style="text-align:center; margin:4px 0; font-weight:bold;">Receipt</div>

    <!-- QR + ORDER INFO -->
    <div style="display:flex; gap:6px; align-items:flex-start;">
      <img src="${qrDataUrl}" crossorigin="anonymous" style="width:60px;height:60px;" />

      <div style="flex:1; font-size:11px;">
        <div><b># ${order.id}</b></div>
        <div><b>Date:</b> ${new Date(order.createdAt).toLocaleString()}</div>
        <div><b>Name:</b> ${order.customer?.name || "-"}</div>
        <div><b>Phone:</b> ${order.customer?.phone || "-"}</div>
      </div>
    </div>

    <div style="border-top:1px dashed #999; margin:6px 0;"></div>

    <!-- ITEMS TABLE -->
    <table style="width:100%; table-layout:fixed; border-collapse:collapse; font-size:11px;">
      <thead>
        <tr>
          <th style="width:15px; text-align:left;">#</th>
          <th style="width:110px; text-align:left;">Item</th>
          <th style="width:25px; text-align:center;">Qty</th>
          <th style="width:60px; text-align:right;">Amount</th>
        </tr>
      </thead>

      <tbody>
        ${order.lines
          .map(
            (l: any, i: number) => `
            <tr>
              <td>${i + 1}</td>
              <td>${l.itemName} <span style="font-size:9px; color:#555;">(${l.serviceName})</span></td>
              <td style="text-align:center;">${l.qty}</td>
              <td style="text-align:right;">${currencySymbol}${l.total.toFixed(2)}</td>
            </tr>`
          )
          .join("")}
      </tbody>
    </table>

    <div style="border-top:1px dashed #999; margin:6px 0;"></div>

    <!-- SUMMARY -->
    <div style="display:flex; justify-content:space-between;">

      <!-- LEFT SECTION -->
      <div style="width:50%; padding-right:4px; border-right:1px dashed #ccc;">
        <div style="font-weight:bold; font-size:12px;">
          Total Qty - ${totalQty}
        </div>
      </div>

      <!-- RIGHT SECTION -->
      <div style="width:48%; padding-left:6px; font-size:11px;">
        <div style="display:flex; justify-content:space-between;">
          <span>Subtotal</span>
          <span>${currencySymbol}${order.subtotal.toFixed(2)}</span>
        </div>

        <div style="display:flex; justify-content:space-between;">
          <span>CGST</span>
          <span>${currencySymbol}${cgstamt.toFixed(2)}</span>
        </div>

        <div style="display:flex; justify-content:space-between;">
          <span>SGST</span>
          <span>${currencySymbol}${sgstamt.toFixed(2)}</span>
        </div>

        <div style="
          display:flex;
          justify-content:space-between;
          margin-top:6px;
          font-size:13px;
          font-weight:bold;
        ">
          <span>Total</span>
          <span>${currencySymbol}${formatAmount(grandTotal)}</span>
        </div>
      </div>

    </div>

    <div style="border-top:1px dashed #999; gap:6px; margin:6px 0;"></div>

    <!-- FOOTER -->
    <!--  Add Terms & Conditions (small text) -->
    <div style="margin-top:10px; font-size:8px; line-height:1.3; text-align:center; color:#444;">
      <p style="text-align:left;">Desclaimer:</p>
      <p style="text-align:left;">${TermsConditions.replace(/\n/g, "<br/>")}</p>
    </div>

    <div style="border-top:2px solid #000; margin:8px 0;"></div>
    
    <div style="text-align:center; font-size:12px; font-weight:bold; font-style:italic; margin-top:12px;">
      Thank you! Visit again!
    </div>

    <div style="text-align:center; font-size:10px; margin-top:4px; opacity:0.7;">
      Powered by Laundry Hive
    </div>

  </div>
  `;

}






  // -------------------------------------------------------------
  // RENDER
  // -------------------------------------------------------------
  return (
    <>
      <div className="w-full h-screen grid grid-cols-12 gap-3 p-3 overflow-hidden bg-white dark:bg-neutral-900">

        {/* ------------------------------------------------------
            LEFT PANEL (ITEMS + SERVICES)
        ------------------------------------------------------ */}
        <div className="col-span-8 flex flex-col gap-3 overflow-hidden">

          <h1 className="text-xl font-semibold">Create Order (POS)</h1>


          {/* ITEMS GRID */}
          <Card className="p-3 flex-1 overflow-hidden">
            <div className="flex justify-between mb-2">
              <p className="text-sm font-semibold">Items</p>

              <Input
                placeholder="Search items..."
                className="w-48"
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
              />
            </div>

            <div
              className="grid grid-cols-6 gap-2 overflow-y-auto pr-1"
              style={{ maxHeight: "calc(100vh - 250px)" }} // prevents full screen scroll
            >
              {itemsQuery.data
                ?.filter((it) =>
                  it.name.toLowerCase().includes(itemSearch.toLowerCase())
                )
                .map((it) => (
                  <button
                    key={it.id}
                    onClick={() => {
                      setSelectedItemId(it.id);
                      setServiceSearch("");
                    }}
                    className={`p-2 border rounded flex flex-col items-center justify-center h-[95px] transition 
                      ${isItemSelected(it.id) ? "bg-green-100 border-green-500" : "hover:bg-gray-50"}`}

                  >
                    <img
                      src={getIconURL(it.iconPath, it.name.toLowerCase())}
                      className="w-10 h-10 object-contain"
                    />
                    <p className="text-[11px] mt-1 truncate">{it.name}</p>
                  </button>
                ))}
            </div>
          </Card>

          {/* SERVICES MODAL */}
          {selectedItemId && (
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3">
              <div className="bg-white dark:bg-neutral-800 p-4 rounded w-[700px]">
                <div className="flex justify-between mb-3">
                  <h3 className="font-semibold text-lg">Select Service</h3>
                  <button onClick={() => setSelectedItemId(null)}>
                    <X />
                  </button>
                </div>

                {/* SEARCH SERVICES */}
                <Input
                  placeholder="Search services..."
                  value={serviceSearch}
                  onChange={(e) => setServiceSearch(e.target.value)}
                  className="mb-3"
                />

                <div
                  className="grid grid-cols-3 gap-3 overflow-y-auto pr-2"
                  style={{ maxHeight: "70vh" }}
                >
                  {(servicesQuery.data || [])
                    .filter((s: ServiceType) =>
                      s.name.toLowerCase().includes(serviceSearch.toLowerCase())
                    )
                    .map((s: ServiceType) => (
                      <button
                        key={s.id}
                        onClick={() => addServiceToOrder(s)}
                        className={`p-3 border rounded flex flex-col items-center transition
                          ${isServiceSelected(selectedItemId!, s.id) 
                            ? "bg-green-100 border-green-500" 
                            : "hover:bg-gray-50"}`}
                      >
                        <img
                          src={getIconURL(
                            s.iconPath,
                            s.name.toLowerCase()
                          )}
                          className="w-10 h-10 object-contain"
                        />
                        <p className="text-xs font-medium mt-1">{s.name}</p>
                        <p className="text-xs text-gray-500">
                          {currency?.currencySymbol} {formatAmount(s.basePrice)}
                        </p>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ------------------------------------------------------
            RIGHT PANEL — ORDER SUMMARY
        ------------------------------------------------------ */}
        <div className="col-span-4 flex flex-col">
          <Card className="p-3 flex flex-col h-full">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-lg font-semibold">Order Summary</h2>

            <p className="text-xs text-gray-600">
              Order ID: <b>{nextOrderIdQuery.data?.orderId || "—"}</b>
            </p>
          </div>

          {/* CUSTOMER SECTION */}
          {!servicesModalOpen && (
            <div className="mb-3 relative">

              {/* If NOT selected → show search + add */}
              {!selectedCustomer && (
                <>
                  <label className="text-xs font-semibold text-gray-600">Customer</label>

                  <div className="flex gap-2 mt-1">
                    <Input
                      placeholder="Search name or phone..."
                      value={customerSearch}
                      onChange={(e) => {
                        const v = e.target.value.trim();
                        setCustomerSearch(v);
                        setShowCustomerDropdown(v.length >= 2);
                      }}
                    />
                    <Button onClick={() => setShowCustomerModal(true)}>
                      <PlusCircle className="w-4 h-4" />
                      Add
                    </Button>
                  </div>

                  {/* Dropdown */}
                  {showCustomerDropdown &&
                    !showCustomerViewModal &&
                    !showCustomerModal && (
                      <div className="absolute left-0 right-0 mt-1 bg-white border rounded shadow max-h-40 overflow-y-auto z-20">

                        {(customersQuery.data as Customer[] || [])
                          .filter((c) =>
                            (c.name + " " + c.phone)
                              .toLowerCase()
                              .includes(customerSearch.toLowerCase())
                          )
                          .map((c) => (
                            <div
                              key={c.id}
                              className="p-2 border-b cursor-pointer hover:bg-gray-100"
                              onClick={() => {
                                setSelectedCustomer({
                                  ...c,
                                  address: normalizeAddr(c.address),
                                  pickupAddress: normalizeAddr(c.pickupAddress),
                                });
                                setShowCustomerDropdown(false);
                                setCustomerSearch("");
                              }}
                            >
                              <div className="font-medium">{c.name}</div>
                              <div className="text-xs text-gray-500">{c.phone}</div>
                            </div>
                          ))}
                      </div>
                    )}
                </>
              )}

              {/* SELECTED CUSTOMER CARD */}
              {selectedCustomer && (
                <div className="mb-1 flex items-center justify-between">
                  <div
                    className="p-2 border rounded bg-gray-50 text-xs cursor-pointer hover:bg-gray-100 transition w-full"
                    onClick={() => setShowCustomerViewModal(true)}
                  >
                    <div className="font-semibold text-sm">{selectedCustomer.name}</div>
                    <div className="text-gray-600">{selectedCustomer.phone}</div>
                  </div>

                  <button
                    onClick={() => setSelectedCustomer(null)}
                    className="ml-2 text-red-500 hover:text-red-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              )}

            </div>
          )}


            {/* TOTALS */}
            <Card className="p-3 bg-gray-50 mb-1">

              <div className="grid grid-cols-2 gap-2">

                {/* ---------------- LEFT SIDE — QTY SUMMARY ---------------- */}
                <div>
                  <p className="text-xs text-gray-500">Total Qty</p>
                  <p className="text-lg font-semibold">{totalQty}</p>

                  {/* QTY DETAILS DROPDOWN */}
                  <details className="mt-2 text-xs">
                    <summary className="cursor-pointer flex items-center gap-1">
                      <ChevronDown size={12} />
                      Qty details
                    </summary>

                    <div className="mt-2 space-y-1">

                      {/* BREAKDOWN: Group items by itemName */}
                      {Object.entries(
                        orderLines.reduce((acc, line) => {
                          acc[line.itemName] = (acc[line.itemName] || 0) + line.qty;
                          return acc;
                        }, {} as Record<string, number>)
                      ).map(([itemName, qty]) => (
                        <div key={itemName} className="flex justify-between">
                          <span>{itemName}</span>
                          <span>{qty}</span>
                        </div>
                      ))}

                    </div>
                  </details>
                </div>

                {/* ---------------- RIGHT SIDE — AMOUNT SUMMARY ---------------- */}
                <div className="text-right">
                  <p className="text-xs text-gray-500">Total Amount</p>
                  <p className="text-lg font-semibold">
                    {currency?.currencySymbol} {formatAmount(grandTotal)}
                  </p>

                  {/* EXISTING AMOUNT BREAKDOWN */}
                  <details className="mt-2 text-xs">
                    <summary className="cursor-pointer flex items-center justify-end gap-1">
                      <ChevronDown size={12} />
                      Total details
                    </summary>

                    <div className="mt-2 space-y-1">

                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{currency?.currencySymbol} {formatAmount(subtotal)}</span>
                      </div>

                      <div className="flex justify-between">
                        <span>CGST ({cgst}%)</span>
                        <span>{currency?.currencySymbol} {formatAmount(cgstamt)}</span>
                      </div>

                      <div className="flex justify-between">
                        <span>SGST ({sgst}%)</span>
                        <span>{currency?.currencySymbol} {formatAmount(sgstamt)}</span>
                      </div>

                      <div className="flex justify-between font-semibold border-t pt-1">
                        <span>Final Total</span>
                        <span>{currency?.currencySymbol} {formatAmount(grandTotal)}</span>
                      </div>

                    </div>
                  </details>
                </div>
              </div>

            </Card>


            {/* ORDER ITEMS (scrollable body, fixed header) */}
            <div className="border rounded bg-white dark:bg-neutral-900 flex flex-col"
                style={{ height: "320px" }}   // adjust height as you prefer
            >

              {/* TABLE HEADER (NOT SCROLLING) */}
              <div className="border-b bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-gray-300">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      <th className="p-2 text-left w-6">#</th>
                      <th className="p-2 text-left">Item</th>
                      <th className="p-2 text-left">Service</th>
                      <th className="p-2 text-center w-20">Qty</th>
                      <th className="p-2 text-right w-20">Amt ({currency?.currencySymbol})</th>
                      <th className="p-2 w-10"></th>
                    </tr>
                  </thead>
                </table>
              </div>

              {/* SCROLLABLE BODY (ONLY THIS PART SCROLLS) */}
              <div className="overflow-y-auto flex-1">
                <table className="w-full text-xs">
                  <tbody>
                    {orderLines.length ? (
                      orderLines.map((l, i) => (
                        <tr
                          key={l.id}
                          className="border-b hover:bg-gray-50 dark:hover:bg-neutral-800 transition"
                        >
                          <td className="p-2">{i + 1}</td>

                          <td className="p-2 truncate">{l.itemName}</td>

                          <td className="p-2 truncate">{l.serviceName}</td>

                          <td className="p-2 text-center">
                            <div className="inline-flex items-center border rounded overflow-hidden">
                              <button
                                className="px-2 hover:bg-gray-200 dark:hover:bg-neutral-700"
                                onClick={() => updateQty(l.id, l.qty - 1)}
                              >
                                <Minus size={12} />
                              </button>

                              <span className="px-3">{l.qty}</span>

                              <button
                                className="px-2 hover:bg-gray-200 dark:hover:bg-neutral-700"
                                onClick={() => updateQty(l.id, l.qty + 1)}
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </td>

                          <td className="p-2 text-right font-semibold">
                             {formatAmount(l.total)}
                          </td>

                          <td className="p-2 text-right">
                            <button
                              className="text-red-500 hover:text-red-700"
                              onClick={() => removeLine(l.id)}
                            >
                              <X size={14} />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-4 text-center text-gray-500 dark:text-gray-400"
                        >
                          No items added
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>




            {/* BUTTONS */}
            <div className="grid grid-cols-3 gap-2 mt-3">
              <Button variant="secondary" onClick={() => navigate(-1)}>
                Back
              </Button>
              <Button variant="outline" onClick={resetOrder}>
                Reset
              </Button>
              <Button
                disabled={
                  !selectedCustomer || orderLines.length === 0
                }
                onClick={() => createOrderMutation.mutate()}
                className="font-semibold"
              >
                {createOrderMutation.isPending
                  ? "Creating..."
                  : "Create Order"}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* CUSTOMER VIEW POPUP */}
      {showCustomerViewModal && selectedCustomer && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50">
          <div className="bg-white dark:bg-neutral-800 p-5 rounded-lg w-[450px]">

            {/* Header */}
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-semibold">Customer Details</h3>

              {/* EDIT ICON INSIDE POPUP */}
              <button
                className="text-gray-600 hover:text-gray-800"
                onClick={() => {
                  // preload data to edit
                  setCustomerForm({
                    name: selectedCustomer.name,
                    phone: selectedCustomer.phone,
                    secondaryPhone: selectedCustomer.secondaryPhone || "",
                    email: selectedCustomer.email || "",
                    address: normalizeAddr(selectedCustomer.address),
                    pickupAddress: normalizeAddr(selectedCustomer.pickupAddress),
                  });
                  setShowCustomerViewModal(false);
                  setShowCustomerModal(true); // Open EDIT modal
                }}
              >
                <Edit2 className="w-5 h-5" />
              </button>
            </div>

            {/* CUSTOMER DETAILS INSIDE POPUP */}
            <div className="text-sm space-y-2">
              <p><b>Name:</b> {selectedCustomer.name}</p>
              <p><b>Phone:</b> {selectedCustomer.phone}</p>

              {selectedCustomer.secondaryPhone && (
                <p><b>Secondary Phone:</b> {selectedCustomer.secondaryPhone}</p>
              )}

              {selectedCustomer.email && (
                <p><b>Email:</b> {selectedCustomer.email}</p>
              )}

              <p><b>Address:</b><br /> {normalizeAddr(selectedCustomer.address)}</p>

              <p><b>Pickup Address:</b><br /> {normalizeAddr(selectedCustomer.pickupAddress)}</p>
            </div>

            {/* Close Button */}
            <div className="mt-4 text-right">
              <Button variant="secondary" onClick={() => setShowCustomerViewModal(false)}>
                Close
              </Button>
            </div>
            
          </div>
        </div>
      )}



      {/* ------------------------------------------------------
          CUSTOMER ADD / EDIT MODAL
      ------------------------------------------------------ */}
      {showCustomerModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3">
          <div className="bg-white dark:bg-neutral-800 p-4 rounded w-[500px]">
            <div className="flex justify-between mb-3">
              <h3 className="text-lg font-semibold">Add / Edit Customer</h3>
              <button onClick={() => setShowCustomerModal(false)}>
                <X />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <Input
                placeholder="Name"
                value={customerForm.name}
                onChange={(e) =>
                  setCustomerForm({
                    ...customerForm,
                    name: e.target.value,
                  })
                }
              />

              <Input
                placeholder="Phone"
                value={customerForm.phone}
                onChange={(e) =>
                  setCustomerForm({
                    ...customerForm,
                    phone: e.target.value,
                  })
                }
              />

              <Input
                placeholder="Secondary Phone"
                value={customerForm.secondaryPhone}
                onChange={(e) =>
                  setCustomerForm({
                    ...customerForm,
                    secondaryPhone: e.target.value,
                  })
                }
              />

              <Input
                placeholder="Email"
                value={customerForm.email}
                onChange={(e) =>
                  setCustomerForm({
                    ...customerForm,
                    email: e.target.value,
                  })
                }
              />

              <textarea
                placeholder="Address"
                value={customerForm.address}
                onChange={(e) =>
                  setCustomerForm({
                    ...customerForm,
                    address: e.target.value,
                  })
                }
                className="col-span-2 p-2 border rounded text-sm"
              />

              <textarea
                placeholder="Pickup Address"
                value={customerForm.pickupAddress}
                onChange={(e) =>
                  setCustomerForm({
                    ...customerForm,
                    pickupAddress: e.target.value,
                  })
                }
                className="col-span-2 p-2 border rounded text-sm"
              />
            </div>

            <div className="flex gap-2">
              <Button
                className="flex-1"
                onClick={() => saveCustomer()}
              >
                Save Customer
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowCustomerModal(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}


