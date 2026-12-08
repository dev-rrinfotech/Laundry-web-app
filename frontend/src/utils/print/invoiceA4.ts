import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import QRCode from "qrcode";
import { resolveIconPath } from "../../utils/resolveIconPath";
import { api } from "../../api/index";

/* ----------------------------------
   Types (same as 80mm)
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
  autoPrintInvoice: boolean;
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
   MAIN A4 GENERATOR
----------------------------------- */
export async function generateInvoiceA4PDF(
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
    scale: 4,
    margin: 1,
  });

  const termsText = TermsConditions ?? "";

  /* ----------------------------------
     A4 HTML
  ----------------------------------- */
  const html = `
  <html>
    <head>
      <style>
        /* RESET */
        * {
          box-sizing: border-box;
        }

        html, body {
          margin: 0;
          padding: 0;
          background: #fff;
        }

        body {
          font-family: "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          font-size: 12px;
          color: #000;
        }

        /* A4 PAGE */
        .container {
          width: 210mm;               /* True A4 width */
          min-height: 297mm;          /* True A4 height */
          margin: 0 auto;             /* Center horizontally */
          padding: 16mm 14mm;         /* Balanced print margins */
        }

        /* HEADER */
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 2px solid #000;
          padding-bottom: 10px;
          margin-bottom: 12px;
        }

        .store-info {
          max-width: 65%;
        }

        .store-info h2 {
          margin: 0 0 4px 0;
          font-size: 20px;
          font-weight: 700;
          letter-spacing: 0.3px;
        }

        .meta {
          text-align: right;
          font-size: 11px;
          line-height: 1.4;
        }

        /* SECTIONS */
        .section {
          margin-top: 12px;
          line-height: 1.5;
        }

        /* TABLE */
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 12px;
          font-size: 11.5px;
        }

        th, td {
          border: 1px solid #ccc;
          padding: 6px 8px;
          vertical-align: top;
        }

        th {
          background: #f3f3f3;
          font-weight: 600;
          text-transform: uppercase;
          font-size: 10.5px;
          letter-spacing: 0.4px;
        }

        .right {
          text-align: right;
        }

        .center {
          text-align: center;
        }

        /* SUMMARY */
        .summary {
          width: 42%;
          margin-left: auto;
          margin-top: 14px;
          font-size: 11.5px;
        }

        .summary td {
          border: none;
          padding: 4px 0;
        }

        .summary tr:last-child td {
          font-size: 13.5px;
          font-weight: 700;
          border-top: 2px solid #000;
          padding-top: 6px;
        }

        .signature-row {
          display: flex;
          justify-content: space-between;
          margin-top: 40px;
        }

        .signature-box {
          width: 45%;
          text-align: center;
          font-size: 10px;
        }

        .signature-line {
          border-bottom: 1px solid #000;
          height: 32px;
          margin-bottom: 4px;
        }

        .signature-label {
          font-weight: 600;
        }


        /* FOOTER */
        .footer {
          margin-top: 20px;
          font-size: 10px;
          color: #444;
          line-height: 1.4;
        }

        /* PRINT SAFETY */
        @media print {
          body {
            color: #000;
          }

          img {
            filter: grayscale(100%);
          }

          th {
            background: #eaeaea !important;
          }

          * {
            box-shadow: none !important;
            text-shadow: none !important;
          }
        }

      </style>
    </head>


    <body>
      <div class="container">

        <!-- HEADER -->
        <div class="header">
          <div class="store-info">
            ${
              storeLogo
                ? `<img src="${absoluteLogoUrl(
                    storeLogo
                  )}" style="height:60px;margin-bottom:6px;" />`
                : ""
            }
            <h2>${storeName}</h2>
            ${storeAddress ? `<div>${storeAddress}</div>` : ""}
            ${storePhone ? `<div>📞 ${storePhone}</div>` : ""}
            ${storeGstNumber ? `<div>GST: ${storeGstNumber}</div>` : ""}
          </div>

          <div class="meta">
            <div><b>Invoice No:</b> ${invoiceNo ?? "-"}</div>
            <div><b>Date:</b> ${new Date(invoiceDate).toLocaleString()}</div>
            <!-- img src="${qrDataUrl}" style="width:90px;margin-top:6px;" / -->
          </div>
        </div>

        <!-- CUSTOMER -->
        <div class="section">
          <b>Billed To</b><br/>
          ${order.customer?.name ?? "-"}<br/>
          ${order.customer?.phone ?? "-"}<br/>
          ${normalizeAddr(order.customer?.address)}<br/>
          GST: ${order.customer?.gstNumber ?? "-"}
        </div>

        <!-- ITEMS -->
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th>Service</th>
              <th class="center">Qty</th>
              <th class="center">Rate</th>
              <th class="center">CGST</th>
              <th class="right">SGST</th>
              <th class="right">Amount</th>
            </tr>
          </thead>
            <tbody>
              ${order.lines
                .map((l, i) => {
                  const base = Number(l.total);
                  const cgstLineAmt = (base * cgstPercent) / 100;
                  const sgstLineAmt = (base * sgstPercent) / 100;
                  const lineTotal = base + cgstLineAmt + sgstLineAmt;

                  return `
                    <tr>
                      <td>${i + 1}</td>
                      <td>${l.itemName}</td>
                      <td>${l.serviceName}</td>
                      <td class="center">${l.qty}</td>
                      <td class="center">
                        ${currencySymbol}${base.toFixed(2)}
                      </td>
                      <td class="center">
                        ${currencySymbol}${cgstLineAmt.toFixed(2)}
                      </td>
                      <td class="right">
                        ${currencySymbol}${sgstLineAmt.toFixed(2)}
                      </td>
                      <td class="right">
                        ${currencySymbol}${lineTotal.toFixed(2)}
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>

        </table>

        <!-- SUMMARY -->
        <table class="summary">
          <tr>
            <td>Total Qty</td>
            <td class="right">${totalQty}</td>
          </tr>
          <tr>
            <td>Subtotal</td>
            <td class="right">${currencySymbol}${subtotal.toFixed(2)}</td>
          </tr>
          <tr>
            <td>CGST</td>
            <td class="right">${currencySymbol}${cgstAmt.toFixed(2)}</td>
          </tr>
          <tr>
            <td>SGST</td>
            <td class="right">${currencySymbol}${sgstAmt.toFixed(2)}</td>
          </tr>
          <tr>
            <td>Discount</td>
            <td class="right">− ${currencySymbol}${order.discount.toFixed(
              2
            )}</td>
          </tr>
          <tr>
            <td>Grand Total</td>
            <td class="right">${currencySymbol}${order.grandTotal.toFixed(
              2
            )}</td>
          </tr>
        </table>

        <!-- TERMS -->
        ${
          termsText
            ? `<div class="footer">
                <b>Terms & Conditions</b><br/>
                ${termsText.replace(/\n/g, "<br/>")}
              </div>`
            : ""
        }

        <div class="signature-row">
        <div class="signature-box">
          <div class="signature-line"></div>
          <div class="signature-label">Customer Signature</div>
        </div>

        <div class="signature-box">
          <div class="signature-line"></div>
          <div class="signature-label">Authorized Signature</div>
        </div>
      </div>


        <div class="footer" style="text-align:center;margin-top:20px;">
          Thank you for your business!<br/>
          Powered by Laundry Hive
        </div>

      </div>
    </body>
  </html>
  `;

  /* ----------------------------------
     Render to PDF
  ----------------------------------- */
  // ===== HTML CAPTURE IFRAME =====
  const captureIframe = document.createElement("iframe");
  captureIframe.style.position = "fixed";
  captureIframe.style.left = "-9999px";
  captureIframe.style.width = "794px";
  captureIframe.srcdoc = html;
  document.body.appendChild(captureIframe);

  await new Promise((r) => setTimeout(r, 400));

  const el = captureIframe.contentDocument?.body;
  if (!el) return;


  const canvas = await html2canvas(el, {
    scale: 2,
    backgroundColor: "#fff",
    useCORS: true,
  });

  const imgData = canvas.toDataURL("image/png");

  const pdf = new jsPDF("p", "mm", "a4");

const pageWidth = pdf.internal.pageSize.getWidth();
const pageHeight = pdf.internal.pageSize.getHeight();

const imgWidth = pageWidth;
const imgHeight = (canvas.height * imgWidth) / canvas.width;

let position = 0;
let heightLeft = imgHeight;
let page = 1;


/* First page */
pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
heightLeft -= pageHeight;

/* Remaining pages */
while (heightLeft > 10) {
  position -= pageHeight;
  pdf.addPage();
  pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
  heightLeft -= pageHeight;
  page++;
}



/* Page numbers */
const totalPages = pdf.getNumberOfPages();
for (let i = 1; i <= totalPages; i++) {
  pdf.setPage(i);
  pdf.setFontSize(9);
  pdf.setTextColor(120);
  pdf.text(
    `Page ${i} of ${totalPages}`,
    pageWidth / 2,
    pageHeight - 8,
    { align: "center" }
  );
}


if (options.autoDownloadInvoice) {
  pdf.save(`invoice_${invoiceNo}.pdf`);
}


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
