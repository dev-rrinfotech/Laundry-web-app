import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { resolveIconPath } from "../../utils/resolveIconPath";
import { api } from "../../api/index";

/* ----------------------------------
   Types
----------------------------------- */
type DeliveryNoteOptions = {
  storeName: string;
  storeLogo?: string | null;
  storePhone?: string | null;
  storeAddress?: string | null;
  currencySymbol: string;
  autoDownloadInvoice: boolean;
  autoPrintInvoice: boolean
};

type ItemQty = {
  itemName: string;
  qty: number;
};

type DeliveryNoteData = {
  orderCode: string;
  invoiceNo?: string;
  customerName?: string;
  items: ItemQty[];        
  totalQty: number;
  grandTotal: number;
};

/* ----------------------------------
   Helpers
----------------------------------- */
function absoluteLogoUrl(path: string | null): string | null {
  if (!path) return null;

  const resolved = resolveIconPath(path);
  if (!resolved) return null;

  if (resolved.startsWith("http")) return resolved;

  return `${import.meta.env.VITE_APP_API_URL}${
    resolved.startsWith("/") ? "" : "/"
  }${resolved}`;
}

/* ----------------------------------
   Main Generator
----------------------------------- */
export async function generateDeliveryNote80mmPDF(
  data: DeliveryNoteData,
  options: DeliveryNoteOptions
) {
  const {
    storeName,
    storeLogo,
    storePhone,
    storeAddress,
    currencySymbol,
  } = options;

  const {
    orderCode,
    invoiceNo,
    customerName,
    items,
    totalQty,
    grandTotal,
  } = data;

  /* ----------------------------------
     Item Summary HTML
  ----------------------------------- */
    const qtySummaryHtml = items
    .map(
        (i, index) => `
        <tr>
            <td style="padding:2px 0;">${index + 1}</td>
            <td style="padding:2px 0;">${i.itemName}</td>
            <td style="padding:2px 0;text-align:right;">${i.qty}</td>
        </tr>
        `
    )
    .join("");

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";


  /* ----------------------------------
     HTML
  ----------------------------------- */
  const html = `
  <html>
    <body
    style="
        margin:0;
        width:226px;
        font-family: Arial, Helvetica, sans-serif;
        font-size:11px;
        color:#000;
    "
    >
    <div id="delivery-note" style="padding:6px;">

        <!-- ================= HEADER ================= -->
        <div style="text-align:center;margin-bottom:6px;">
        ${
            storeLogo
            ? `<img src="${absoluteLogoUrl(
                storeLogo
                )}" style="width:56px;margin-bottom:4px;" />`
            : ""
        }

        <div style="font-size:14px;font-weight:bold;letter-spacing:0.3px;">
            ${storeName}
        </div>

        ${
            storeAddress
            ? `<div style="font-size:10px;line-height:1.3;">${storeAddress}</div>`
            : ""
        }

        ${
            storePhone
            ? `<div style="font-size:10px;margin-top:2px;">📞 ${storePhone}</div>`
            : ""
        }
        </div>

        <div style="border-top:2px solid #000;margin:6px 0;"></div>

        <!-- ================= TITLE ================= -->
        <div
        style="
            text-align:center;
            font-weight:bold;
            font-size:12px;
            letter-spacing:0.5px;
            margin-bottom:6px;
        "
        >
        DELIVERY CHELLAN
        </div>

        <!-- ================= DETAILS ================= -->
        <div style="font-size:11px;line-height:1.5;">
        <div><b>Customer</b> : ${customerName ?? "-"}</div>
        <div><b>Invoice No</b> : ${invoiceNo ?? "-"}</div>
        <div><b>Order No</b> : ${orderCode}</div>
        <div><b>Grand Total</b> : ${currencySymbol}${grandTotal.toFixed(2)}</div>
        </div>

        <div style="border-top:1px dashed #999;margin:6px 0;"></div>

        <!-- ================= ITEM SUMMARY ================= -->
        <div style="margin-top:6px;">

        <div
            style="
            font-weight:bold;
            font-size:11px;
            margin-bottom:4px;
            "
        >
            Item Summary
        </div>

        <table
            style="
            width:100%;
            border-collapse:collapse;
            font-size:11px;
            "
        >
            <thead>
            <tr>
                <th style="width:20px;text-align:left;padding:4px 0;">#</th>
                <th style="text-align:left;padding:4px 0;">Item</th>
                <th style="width:32px;text-align:right;padding:4px 0;">Qty</th>
            </tr>
            </thead>


            <tbody>
            ${qtySummaryHtml}
            </tbody>
        </table>

        <!-- TOTAL QTY -->
        <div
            style="
            display:flex;
            justify-content:space-between;
            margin-top:4px;
            font-weight:bold;
            font-size:12px;
            "
        >
            <span>Total Qty</span>
            <span>${totalQty}</span>
        </div>
        </div>

        <div style="border-top:1px dashed #999;margin:8px 0;"></div>

        <!-- ================= FOOTER ================= -->
        <div
        style="
            text-align:center;
            margin-top:8px;
            font-size:10px;
            line-height:1.4;
        "
        >
        Thank you!<br/>
        <span style="font-style:italic;">Powered by Laundry Hive</span>
        </div>

    </div>
    </body>

  </html>
  `;

  /* ----------------------------------
     Render to PDF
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


const el = captureIframe.contentDocument?.getElementById("delivery-note");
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
  pdf.save(`Delivery_Note_${invoiceNo}.pdf`);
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
