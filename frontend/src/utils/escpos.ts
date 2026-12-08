import * as EscPosEncoder from "escpos-buffer";

/** Convert store QR code into ESC/POS command bytes */
function escposQr(data: string) {
  const qrData = Buffer.from(data, "utf8");
  const length = qrData.length + 3;

  return Buffer.concat([
    // Select model: 2
    Buffer.from([0x1d, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00]),
    // Set module size
    Buffer.from([0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, 0x06]),
    // Store data in symbol storage area
    Buffer.from([0x1d, 0x28, 0x6b, length & 0xff, (length >> 8) & 0xff, 0x31, 0x50, 0x30]),
    qrData,
    // Print the QR code
    Buffer.from([0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30])
  ]);
}

/**
 * Create ESC/POS receipt with QR Code (80mm)
 */
export async function buildEscPosReceipt(
  order: any,
  options: { storeName?: string; footer?: string } = {}
) {
  const encoder = new (EscPosEncoder as any)();

  encoder.initialize();
  encoder.align("center");
  encoder.size("double", "normal");
  encoder.text(options.storeName || "My Store");
  encoder.size("normal", "normal");
  encoder.text("--------------------------------");

  encoder.align("left");
  encoder.text(`Order: ${order.id}`);
  encoder.text(`Date: ${new Date(order.createdAt).toLocaleString()}`);
  encoder.text(`Customer: ${order.customer?.name || "-"}`);
  encoder.text(`Phone: ${order.customer?.phone || "-"}`);
  encoder.text("--------------------------------");

  // Print items
  order.lines.forEach((l: any) => {
    const name = `${l.itemName} (${l.serviceName})`;
    encoder.text(name);
    encoder.text(`${l.qty}x   ${Number(l.total).toFixed(2)}`);
  });

  encoder.text("--------------------------------");
  encoder.align("right");
  encoder.text(`Subtotal: ${Number(order.subtotal).toFixed(2)}`);
  encoder.text(`GST: ${Number(order.tax).toFixed(2)}`);
  encoder.style("bu");
  encoder.text(`TOTAL: ${Number(order.total).toFixed(2)}`);
  encoder.style("normal");
  encoder.text("");

  // -----------------------------------------------------
  // QR CODE (order id encoded inside ESC/POS command)
  // -----------------------------------------------------
  encoder.align("center");
  const qrBuffer = escposQr(`ORDER:${order.id}`);
  encoder.raw(qrBuffer);
  encoder.text("");

  if (options.footer) {
    encoder.text(options.footer);
    encoder.text("");
  }

  encoder.align("center");
  encoder.text("Thank you!");
  encoder.text("\n\n\n");
  encoder.cut();

  return encoder.encode();
}
