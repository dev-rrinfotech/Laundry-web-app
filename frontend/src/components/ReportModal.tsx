import { motion, AnimatePresence } from "framer-motion";
import { X, FileSpreadsheet } from "lucide-react";
import { Button } from "./ui/button";
import { exportReport } from "../utils/exportReport";

function formatCell(value: any) {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString();
  if (value instanceof Date) return value.toISOString().split("T")[0];
  return String(value);
}

export function ReportModal({
  open,
  title,
  reportKey,
  data,
  fromDate,
  toDate,
  setFromDate,
  setToDate,
  onFetch,
  onClose,
}: any) {
  if (!open) return null;

  const columns = data.length ? Object.keys(data[0]) : [];

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-white dark:bg-neutral-900 rounded-xl w-full max-w-6xl max-h-[85vh] flex flex-col shadow-xl"
          initial={{ scale: 0.9, y: 40 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 40 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
        >
          {/* HEADER */}
          <div className="p-4 border-b flex justify-between items-center">
            <h2 className="text-lg font-semibold">{title}</h2>
            <button onClick={onClose}>
              <X className="w-5 h-5 hover:text-red-500 transition" />
            </button>
          </div>

          {/* FILTER */}
          <div className="p-4 border-b flex flex-wrap gap-3 items-end">
            <div>
              <label className="text-xs text-muted-foreground">From</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="border rounded px-3 py-1 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-muted-foreground">To</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="border rounded px-3 py-1 text-sm"
              />
            </div>

            <Button size="sm" onClick={onFetch}>
              Get Report
            </Button>
          </div>

          {/* BODY */}
          <div className="flex-1 overflow-auto p-4">
            {!data.length ? (
              <p className="text-center text-muted-foreground mt-10">
                No data available for selected date range
              </p>
            ) : (
              <div className="border rounded-lg overflow-auto">
                <table className="w-full text-sm border-collapse">
                  {/* HEADER */}
                  <thead className="sticky top-0 bg-gray-100 dark:bg-neutral-800">
                    <tr>
                      {columns.map((col) => (
                        <th
                          key={col}
                          className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide border-b"
                        >
                          {col.replace(/([A-Z])/g, " $1")}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  {/* BODY */}
                  <tbody>
                    {data.map((row: any, idx: number) => (
                      <tr
                        key={idx}
                        className="odd:bg-white even:bg-gray-50 dark:odd:bg-neutral-900 dark:even:bg-neutral-800 hover:bg-primary/5 transition"
                      >
                        {columns.map((col) => (
                          <td
                            key={col}
                            className="px-3 py-2 border-b text-xs whitespace-nowrap"
                          >
                            {formatCell(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* FOOTER */}
          <div className="p-4 border-t flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>

            <Button
              disabled={!data.length}
              onClick={() =>
                exportReport(reportKey, "excel", fromDate, toDate)
              }
            >
              <FileSpreadsheet className="w-4 h-4 mr-1" />
              Export Excel
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
