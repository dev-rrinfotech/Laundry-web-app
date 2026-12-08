import { stringify } from "csv-stringify";

export const ordersToCsvBuffer = async (rows: any[]): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const stringifier = stringify({
      header: true,
      columns: [
        "orderId",
        "branchId",
        "customerName",
        "customerPhone",
        "total",
        "status",
        "paymentStatus",
        "createdAt",
        "items_count",
        "items_summary",
      ],
    });

    const chunks: Buffer[] = [];

    stringifier.on("readable", () => {
      let chunk;
      while ((chunk = stringifier.read()) !== null) {
        chunks.push(Buffer.from(chunk));
      }
    });

    stringifier.on("error", (err: unknown) => {
      reject(err);
    });

    stringifier.on("finish", () => {
      resolve(Buffer.concat(chunks));
    });

    for (const r of rows) {
      stringifier.write([
        r.id,
        r.branchId,
        r.customer?.name ?? "",
        r.customer?.phone ?? "",
        String(r.total),
        r.status,
        r.paymentStatus,
        new Date(r.createdAt).toISOString(),
        r.items?.length ?? 0,
        r.items
          ?.map((it: any) => `${it.qty}x ${it.itemService?.name ?? ""}`)
          .join(" | "),
      ]);
    }

    stringifier.end();
  });
};
