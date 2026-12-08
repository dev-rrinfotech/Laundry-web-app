import { api } from "../api";

export async function exportReport(
  type: string,
  format: "excel" | "pdf" | "csv",
  from?: string,
  to?: string
) {
  try {
    const res = await api.get(
      `/admin/reports/${type}/export`,
      {
        params: { from, to, format },
        responseType: "blob", 
      }
    );

    // Detect filename from headers (optional)
    const contentDisposition = res.headers["content-disposition"];
    let fileName = `${type}-report`;

    if (contentDisposition) {
      const match = contentDisposition.match(/filename="?(.+)"?/);
      if (match?.[1]) fileName = match[1];
    } else {
      fileName += format === "excel" ? ".xlsx" : `.${format}`;
    }

    // Create download
    const blob = new Blob([res.data]);
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();

    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Export failed", err);
    alert("Failed to export report");
  }
}
