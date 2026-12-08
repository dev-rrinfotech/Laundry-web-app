import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import QRCode from "qrcode";
import { resolveIconPath } from "../../utils/resolveIconPath";
import { api } from "../../api/index";

/* ----------------------------------
   Types
----------------------------------- */
type InvoiceOptions = {
  currencySymbol: string;
  storeName: string;
  storeLogo?: string | null;
  storePhone?: string | null;
  storeAddress?: string | null;
  storeGstNumber?: string | null;
  cgstPercent: number;
  sgstPercent: number;
  TermsConditions?: string | null;
  apiBaseUrl: string;
  discount: number;
  invoiceNo?: string;
  invoiceDate: string;
  autoDownloadInvoice: boolean;
  autoPrintInvoice: boolean
};

type OrderLine = {
  itemName: string;
  serviceName: string;
  qty: number;
  total: number;
};

type Order = {
  id: number | string;
  orderCode: string;
  createdAt: string;
  subtotal: number;
  total: number;
  discount: number;
  grandTotal: number;
  customer?: {
    name?: string;
    phone?: string;
    gstNumber?: string | null;
    address?: string;
  };
  lines: OrderLine[];
};

/* ----------------------------------
   Main Generator
----------------------------------- */
export async function generateInvoice80mmPDF(
  order: Order,
  options: InvoiceOptions
) {
  if (!order) return;

    const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";


  const {
    currencySymbol,
    storeName,
    storeLogo,
    storePhone,
    storeAddress,
    storeGstNumber,
    invoiceNo,
    invoiceDate,
    cgstPercent,
    sgstPercent,
    TermsConditions,
  } = options;

  const subtotal = order.subtotal;
  const cgstAmt = (subtotal * cgstPercent) / 100;
  const sgstAmt = (subtotal * sgstPercent) / 100;
  const totalQty = order.lines.reduce((n, l) => n + l.qty, 0);

  const qrDataUrl = await QRCode.toDataURL(String(order.id), {
    scale: 3,
    margin: 1,
  });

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

  /* ----------------------------------
     Receipt HTML
  ----------------------------------- */
  const html = `
  <html>
    <body style="margin:0;width:226px;font-family:Arial,sans-serif;">
      <div id="receipt" style="padding:6px;font-size:11px;">

        <!-- HEADER -->
        <div style="text-align:center; margin-bottom:6px;">
          ${storeLogo ? `<img src="${absoluteLogoUrl(storeLogo)}" style="width:58px; margin-bottom:3px;" />` : ""}
          <div style="font-size:14px; font-weight:bold; margin-bottom:2px;">${storeName}</div>
          ${storeAddress ? `<div style="font-size:10px; margin-bottom:1px;">${storeAddress}</div>` : ""}
          ${storePhone ? `<div style="font-size:10px;">📞 ${storePhone}</div>` : ""}
          ${storeGstNumber ? `<div style="font-size:10px;">GST: ${storeGstNumber}</div>` : ""}
        </div>

        <div style="border-top:2px solid #000; margin:6px 0;"></div>

        <div style="text-align:center; margin:4px 0; font-weight:bold;">Invoice</div>

        <!-- QR + ORDER INFO -->
        <div style="display:flex; gap:6px; align-items:flex-start;">
          <!-- img src="${qrDataUrl}" crossorigin="anonymous" style="width:60px;height:60px;" / -->

          <div style="flex:1; font-size:11px;">
            <div><b>Invoice No: ${invoiceNo}</b></div>
            <div><b>Order ID:</b> ${order.orderCode}</div>
            <div><b>Date:</b> ${new Date(invoiceDate).toLocaleString()}</div>
            <div><b>Name:</b> ${order.customer?.name || "-"}</div>
            <div><b>Phone:</b> ${order.customer?.phone || "-"}</div>
            <div><b>Address:</b> ${normalizeAddr(order.customer?.address || "-")}</div>
            <div><b>GST NO:</b> ${order.customer?.gstNumber || "-"}</div>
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
          <div style="width:35%; padding-right:4px; border-right:1px dashed #ccc;">
            <div style="font-weight:bold; font-size:12px;">
              Total Qty - ${totalQty}
            </div>
          </div>

          <!-- RIGHT SECTION -->
          <div style="width:63%; padding-left:6px; font-size:11px;">
            <div style="display:flex; justify-content:space-between;">
              <span>Subtotal</span>
              <span>${currencySymbol}${order.subtotal.toFixed(2)}</span>
            </div>

            <div style="display:flex; justify-content:space-between;">
              <span>CGST</span>
              <span>${currencySymbol}${cgstAmt.toFixed(2)}</span>
            </div>

            <div style="display:flex; justify-content:space-between;">
              <span>SGST</span>
              <span>${currencySymbol}${sgstAmt.toFixed(2)}</span>
            </div>

            <div style="border-top:1px dashed #999; gap:6px; margin:6px 0;"></div>

            <div style="display:flex; justify-content:space-between;">
              <span>Total</span>
              <span>${currencySymbol}${order.total.toFixed(2)}</span>
            </div>

            <div style="display:flex; justify-content:space-between;">
              <span>Discount</span>
              <span>${currencySymbol}${order.discount.toFixed(2)}</span>
            </div>

            <div style="
              display:flex;
              justify-content:space-between;
              margin-top:6px;
              font-size:13px;
              font-weight:bold;
            ">
              <span>Grant Total</span>
              <span>${currencySymbol}${order.grandTotal.toFixed(2)}</span>
            </div>
          </div>

        </div>

        <div style="border-top:1px dashed #999; gap:6px; margin:6px 0;"></div>

        <!-- FOOTER -->
        <!--  Add Terms & Conditions (small text) -->
        <div style="margin-top:10px; font-size:8px; line-height:1.3; text-align:center; color:#444;">
          <p style="text-align:left;">Desclaimer:</p>
          <p style="text-align:left;">${(TermsConditions?? "").replace(/\n/g, "<br/>")}</p>
        </div>

        <div style="border-top:2px solid #000; margin:8px 0;"></div>
        
        <div style="text-align:center; font-size:12px; font-weight:bold; font-style:italic; margin-top:12px;">
          Thank you! Visit again!
        </div>

        <div style="text-align:center; font-size:10px; margin-top:4px; opacity:0.7;">
          Powered by Laundry Hive
        </div>
      </div>
    </body>
  </html>
  `;


  /* ----------------------------------
     Render to Canvas
  ----------------------------------- */
// =======================
// CAPTURE IFRAME
// =======================
const captureIframe = document.createElement("iframe");
captureIframe.style.position = "fixed";
captureIframe.style.left = "-9999px";
captureIframe.style.width = "226px";
captureIframe.srcdoc = html;
document.body.appendChild(captureIframe);

await new Promise((r) => setTimeout(r, 300));

const el = captureIframe.contentDocument?.getElementById("receipt");
if (!el) {
  document.body.removeChild(captureIframe);
  return;
}

const canvas = await html2canvas(el, {
  scale: 2,
  width: 226,
  backgroundColor: "#fff",
  useCORS: true,
});

const img = canvas.toDataURL("image/png");

const pdf = new jsPDF({
  unit: "pt",
  format: [226, canvas.height * (226 / canvas.width)],
});

pdf.addImage(
  img,
  "PNG",
  0,
  0,
  226,
  canvas.height * (226 / canvas.width)
);

// =======================
// AUTO DOWNLOAD (FIRST)
// =======================
if (options.autoDownloadInvoice) {
  pdf.save(`invoice_${invoiceNo}.pdf`);
}

// =======================
// AUTO PRINT (SECOND)
// =======================
if (options.autoPrintInvoice) {
  const pdfBlob = pdf.output("blob");

  const reader = new FileReader();
  reader.onloadend = async () => {
    const base64 = (reader.result as string).split(",")[1];

    try {
      await api.post(
        "/print/print-order",
        { imageBase64: base64 },   
        { headers: { Authorization: `Bearer ${token}` } }
      );

    } catch (err) {
      console.error("Backend print failed", err);
    }
  };

  reader.readAsDataURL(pdfBlob);
}




}
