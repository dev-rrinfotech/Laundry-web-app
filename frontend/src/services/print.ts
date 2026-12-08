// src/services/print.ts
import { buildEscPosReceipt } from "../utils/escpos";

export async function sendToBackendUsb(order: any, token: string) {
  const bytes = await buildEscPosReceipt(order, { storeName: "My Store", footer: "Visit again" });
  const base64 = Buffer.from(bytes).toString("base64");

  const res = await fetch("/print/usb", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ dataBase64: base64 }),
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

/**
 * Web Serial API: send ESC/POS bytes to a serial port (works if your printer exposes Serial over USB or Bluetooth SPP).
 */
export async function printViaWebSerial(order: any) {
  const bytes = await buildEscPosReceipt(order, { storeName: "My Store" });

  if (!("serial" in navigator)) {
    throw new Error("Web Serial API not supported in this browser");
  }
  // Request port
  // optionalFilters: set vendorId/productId for your device if known to speed selection
  const port = await (navigator as any).serial.requestPort();
  await port.open({ baudRate: 9600 }); // typical for many printers; try 19200/9600/115200 as needed

  const writer = port.writable.getWriter();
  await writer.write(bytes);
  await writer.close();
  await port.close();
}

/**
 * Web Bluetooth (BLE) - only works for BLE printers exposing a writable characteristic.
 * Many thermal printers are not BLE GATT devices, but some are. This is provided as an example.
 */
export async function printViaWebBluetooth(order: any) {
  const bytes = await buildEscPosReceipt(order, { storeName: "My Store" });

  if (!("bluetooth" in navigator)) throw new Error("Web Bluetooth API not supported");

  // You need to know the service/characteristic UUID the printer uses.
  // Common found UUIDs: "0000ffe0-0000-1000-8000-00805f9b34fb" (service) and "0000ffe1-0000-1000-8000-00805f9b34fb" (write characteristic)
  const serviceUuid = "0000ffe0-0000-1000-8000-00805f9b34fb";
  const charUuid = "0000ffe1-0000-1000-8000-00805f9b34fb";

  const device = await (navigator as any).bluetooth.requestDevice({
    filters: [{ services: [serviceUuid] }],
    optionalServices: [serviceUuid],
  });

  const server = await device.gatt.connect();
  const service = await server.getPrimaryService(serviceUuid);
  const characteristic = await service.getCharacteristic(charUuid);

  // Split bytes into chunks if needed
  const CHUNK = 128;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const chunk = bytes.slice(i, i + CHUNK);
    await characteristic.writeValue(chunk);
  }

  await server.disconnect();
}
