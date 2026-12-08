import { useState } from "react";
import { Button } from "../components/ui/button";
import { Download } from "lucide-react";
import { api } from "../api/index";

type Props = { branchId: number };

export default function ExportItemsButton({ branchId }: Props) {
  const [loading, setLoading] = useState(false);

  async function download(format: "csv" | "json") {
    try {
      setLoading(true);
      const res = await api.get(`/branches/${branchId}/items/export?format=${format}`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `items-branch-${branchId}.${format === "csv" ? "csv" : "json"}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Export failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex gap-2">
      <Button onClick={() => download("csv")} disabled={loading}><Download className="mr-2" />CSV</Button>
      <Button variant="outline" onClick={() => download("json")} disabled={loading}>JSON</Button>
    </div>
  );
}
