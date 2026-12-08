import { useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { api } from "../../../api/index";
import { Button } from "../../../components/ui/button";
import toast from "react-hot-toast";

export default function GeneralSettings() {
  const { branchId } = useParams();
  const token = localStorage.getItem("authToken") || "";

  // -------------------------------------------------------------------
  // TIMEZONE + CURRENCY MAPPING
  // -------------------------------------------------------------------
  const currencyToTimezone: Record<string, string> = {
    INR: "Asia/Kolkata",
    USD: "America/New_York",
    EUR: "Europe/Berlin",
    GBP: "Europe/London",
    AED: "Asia/Dubai",
    CAD: "America/Toronto",
    AUD: "Australia/Sydney",
    SGD: "Asia/Singapore",
    MYR: "Asia/Kuala_Lumpur",
    LKR: "Asia/Colombo",
    PKR: "Asia/Karachi",
  };

  const base =
    typeof Intl !== "undefined" && Intl.supportedValuesOf
      ? Intl.supportedValuesOf("timeZone")
      : [];

  const extra = [
    "Asia/Kathmandu",
    "Asia/Colombo",
    "Asia/Karachi",
    "Asia/Kolkata",
    "Africa/Lagos",
    "Etc/GMT+5",
  ];

  const allTimezones = Array.from(new Set([...base, ...extra])).sort();

  // -------------------------------------------------------------------
  // FETCH SETTINGS
  // -------------------------------------------------------------------
  const { data, isLoading } = useQuery({
    queryKey: ["generalSettings", branchId],
    queryFn: async () => {
      const res = await api.get(`/admin/settings/${branchId}/general`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
  });

  // -------------------------------------------------------------------
  // FORM STATE
  // -------------------------------------------------------------------
  const [form, setForm] = useState({
    currency: "",
    timezone: "",
    cgstPercent: 0,
    sgstPercent: 0,
    minimumOrderAmount: 0,
    discountEnabled: false,
    discountPercent: 0, 
    invoiceTerms: "",
    receiptEnabled: true,
    autoDownloadReceipt: true,
    autoPrintReceipt: false,
    autoDownloadInvoice: true,
    autoPrintInvoice: false,
    invoiceLayout: "80mm" 
  });

  const isA4Layout = form.invoiceLayout === "A4";


  // -------------------------------------------------------------------
  // PREFILL FORM (FIXED - old logic never worked)
  // -------------------------------------------------------------------
  useEffect(() => {
    if (data) {
      setForm((prev) => ({
        ...prev,
        ...data,
      }));
    }
  }, [data]);

  // -------------------------------------------------------------------
  // TAX AUTO LOGIC (SMART CALCULATOR)
  // -------------------------------------------------------------------
  const totalTax = form.cgstPercent + form.sgstPercent;

  function updateCGST(value: string) {
    const cgst = Number(value) || 0;
    setForm((prev) => ({
      ...prev,
      cgstPercent: cgst,
    }));
  }

  function updateSGST(value: string) {
    const sgst = Number(value) || 0;
    setForm((prev) => ({
      ...prev,
      sgstPercent: sgst,
    }));
  }

  // -------------------------------------------------------------------
  // SAVE SETTINGS WITH TAX VALIDATION
  // -------------------------------------------------------------------
  const updateMutation = useMutation({
    mutationFn: async () => {
      if (form.cgstPercent + form.sgstPercent <= 0) {
        alert("❌ CGST + SGST must be greater than 0");
        return Promise.reject();
      }

      return api.put(`/admin/settings/${branchId}/general`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    onSuccess: () => {
       toast.success(
        `Settings saved successfully`
      );
    },
    onError: (err: any) => {
      toast.error(err.message || err.response?.data?.error || "Failed to save settings");
    },
  });

  const toggleInvoiceOption = (
  key: "autoDownloadInvoice" | "autoPrintInvoice",
  value: boolean
) => {
  const otherKey =
    key === "autoDownloadInvoice"
      ? "autoPrintInvoice"
      : "autoDownloadInvoice";

  //  Prevent both from becoming false
  if (!value && !form[otherKey]) return;

  setForm({ ...form, [key]: value });
};

  const toggleReceiptOption = (
  key: "autoDownloadReceipt" | "autoPrintReceipt",
  value: boolean
) => {
  const otherKey =
    key === "autoDownloadReceipt"
      ? "autoPrintReceipt"
      : "autoDownloadReceipt";

  //  Prevent both from becoming false
  if (!value && !form[otherKey]) return;

  setForm({ ...form, [key]: value });
};



  // -------------------------------------------------------------------
  // LOADING STATE
  // -------------------------------------------------------------------
  if (isLoading) return <div className="p-6">Loading...</div>;

  // -------------------------------------------------------------------
  // UI OUTPUT
  // -------------------------------------------------------------------
return (
  <div className="p-6 max-w-3xl mx-auto text-gray-900 dark:text-gray-100">

    <div className="flex justify-between items-center mb-8">
      <h1 className="text-2xl font-bold tracking-tight">General Settings</h1>

      <Button
        className="px-6"
        onClick={() => updateMutation.mutate()}
      >
        Save Settings
      </Button>
    </div>

    
    <div className="space-y-10">


      {/* ------------------------------ */}
      {/* SECTION: Currency + Timezone */}
      {/* ------------------------------ */}
      <div>
        <h2 className="text-lg font-semibold mb-3">App Settings</h2>

        <div className="
          rounded-2xl border 
          backdrop-blur-sm 
          bg-white/70 dark:bg-neutral-900/60 
          shadow-[0_4px_12px_rgba(0,0,0,0.08)]
          hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]
          transition-all duration-300
          p-6 space-y-6
        ">

          {/* Currency */}
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="text-indigo-600 dark:text-indigo-400 text-xl">💱</div>
              <div>
                <div className="font-semibold text-lg">Currency</div>
                <div className="text-sm text-gray-500">Used for bills & invoices</div>
              </div>
            </div>

            <select
              className="border rounded-lg p-2 min-w-[180px] bg-white dark:bg-neutral-800 shadow-sm"
              value={form.currency}
              onChange={(e) => {
                const currency = e.target.value;
                setForm({
                  ...form,
                  currency,
                  timezone: currencyToTimezone[currency] || form.timezone,
                });
              }}
            >
              <option value="">Select</option>
              <option value="INR">₹ INR</option>
              <option value="USD">$ USD</option>
              <option value="EUR">€ EUR</option>
              <option value="GBP">£ GBP</option>
              <option value="AED">AED</option>
              <option value="CAD">CAD</option>
              <option value="AUD">AUD</option>
              <option value="SGD">SGD</option>
              <option value="MYR">MYR</option>
              <option value="LKR">LKR</option>
              <option value="PKR">PKR</option>
            </select>
          </div>

          {/* Timezone */}
          <div className="border-t pt-6 flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="text-indigo-600 dark:text-indigo-400 text-xl">🌍</div>
              <div>
                <div className="font-semibold text-lg">Timezone</div>
                <div className="text-sm text-gray-500">Scheduling & timestamps</div>
              </div>
            </div>

            <select
              className="border rounded-lg p-2 min-w-[200px] bg-white dark:bg-neutral-800 shadow-sm"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            >
              {allTimezones.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* ------------------------------ */}
      {/* SECTION: TAX SETTINGS */}
      {/* ------------------------------ */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Tax Settings</h2>

        <div className="
          rounded-2xl border 
          backdrop-blur-sm 
          bg-white/70 dark:bg-neutral-900/60 
          shadow-[0_4px_12px_rgba(0,0,0,0.08)]
          hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]
          transition-all duration-300
          p-6 space-y-6
        ">

          {/* CGST */}
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="text-emerald-600 dark:text-emerald-400 text-xl">🏷️</div>
              <div>
                <div className="font-semibold text-lg">CGST (%)</div>
                <div className="text-sm text-gray-500">Central GST percentage</div>
              </div>
            </div>

            <input
              type="number"
              className="border rounded-lg p-2 w-28 text-right bg-white dark:bg-neutral-800 shadow-sm"
              value={form.cgstPercent}
              onChange={(e) => updateCGST(e.target.value)}
            />
          </div>

          {/* SGST */}
          <div className="border-t pt-6 flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="text-emerald-600 dark:text-emerald-400 text-xl">🏷️</div>
              <div>
                <div className="font-semibold text-lg">SGST (%)</div>
                <div className="text-sm text-gray-500">State GST percentage</div>
              </div>
            </div>

            <input
              type="number"
              className="border rounded-lg p-2 w-28 text-right bg-white dark:bg-neutral-800 shadow-sm"
              value={form.sgstPercent}
              onChange={(e) => updateSGST(e.target.value)}
            />
          </div>

          {/* Total Tax */}
          <div className="border-t pt-6 flex items-center justify-between">
            <div className="font-semibold text-lg">Total GST</div>
            <div className="text-xl font-bold text-indigo-600">{totalTax}%</div>
          </div>

        </div>
      </div>

      {/* ------------------------------ */}
      {/* SECTION: DISCOUNTS */}
      {/* ------------------------------ */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Order Settings</h2>

        <div
          className="
            rounded-2xl border 
            backdrop-blur-sm 
            bg-white/70 dark:bg-neutral-900/60 
            shadow-[0_4px_12px_rgba(0,0,0,0.08)]
            hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]
            transition-all duration-300
            p-6 space-y-6
          "
        >

          {/* Minimum Order */}
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="text-blue-600 dark:text-blue-400 text-xl">🧾</div>
              <div>
                <div className="font-semibold text-lg">Minimum Order</div>
                <div className="text-sm text-gray-500">Required billing minimum</div>
              </div>
            </div>

            <input
              type="number"
              className="border rounded-lg p-2 w-32 text-right bg-white dark:bg-neutral-800 shadow-sm"
              value={form.minimumOrderAmount}
              onChange={(e) =>
                setForm({ ...form, minimumOrderAmount: Number(e.target.value) })
              }
            />
          </div>

          {/* Receipt Section */}
          <div className="border-t pt-6 flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="text-blue-600 dark:text-blue-400 text-xl">
                <svg
                  className="w-6 h-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 21V3l-3 2-2-2-2 2-2-2-2 2-3-2v18l3-2 2 2 2-2 2 2 2-2 3 2z"/>
                  <path d="M14 10H10" />
                  <path d="M16 14H8" />
                </svg>
              </div>

                <div>
                  <div className="font-semibold text-lg">Enable Receipt</div>
                  <div className="text-sm text-gray-500">
                    Turn receipt generation on/off
                  </div>

                  {isA4Layout && (
                    <div className="text-xs text-orange-600 mt-1">
                      Receipt is disabled for A4 invoice layout
                    </div>
                  )}
                </div>
              </div>

              <input
                type="checkbox"
                className="toggle-ios"
                checked={form.receiptEnabled}
                disabled={isA4Layout}
                onChange={(e) =>
                  setForm({ ...form, receiptEnabled: e.target.checked })
                }
              />
            </div>


          {/* Receipt Options */}
            {form.receiptEnabled && !isA4Layout && (
              <div className="pl-10 space-y-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.autoDownloadReceipt}
                    onChange={(e) =>
                      toggleReceiptOption("autoDownloadReceipt", e.target.checked)
                    }
                  />
                  Auto-download PDF
                </label>

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.autoPrintReceipt}
                    onChange={(e) =>
                      toggleReceiptOption("autoPrintReceipt", e.target.checked)
                    }
                  />
                  Auto-print receipt
                </label>

                <p className="text-xs text-gray-500">
                  At least one receipt option must be enabled
                </p>
              </div>
            )}


        </div>
      </div>



      {/* ------------------------------ */}
      {/* SECTION: INVOICE TERMS */}
      {/* ------------------------------ */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Invoice Settings</h2>

        <div
          className="
            rounded-2xl border 
            backdrop-blur-sm 
            bg-white/70 dark:bg-neutral-900/60 
            shadow-[0_4px_12px_rgba(0,0,0,0.08)]
            hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]
            transition-all duration-300
            p-6 space-y-6
          "
        >

          {/* Invoice Layout */}
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="text-purple-600 dark:text-purple-400 text-xl">📄</div>
              <div>
                <div className="font-semibold text-lg">Invoice Layout</div>
                <div className="text-sm text-gray-500">Choose print format</div>
              </div>
            </div>

            <select
              className="border rounded-lg p-2 bg-white dark:bg-neutral-800 shadow-sm"
              value={form.invoiceLayout}
              onChange={(e) => setForm({ ...form, invoiceLayout: e.target.value })}
            >
              <option value="A4">A4 (Full Page)</option>
              <option value="80mm">80mm Thermal</option>
            </select>
          </div>
          {/* Auto Download / Print */}
          <div className="pl-10 space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.autoDownloadInvoice}
                onChange={(e) =>
                  toggleInvoiceOption("autoDownloadInvoice", e.target.checked)
                }
              />
              Auto-download invoice
            </label>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.autoPrintInvoice}
                onChange={(e) =>
                  toggleInvoiceOption("autoPrintInvoice", e.target.checked)
                }
              />
              Auto-print invoice
            </label>
            <p className="text-xs text-gray-500">
              At least one invoice option must be enabled
            </p>
          </div>


          {/* Discount Toggle */}
          <div className="border-t pt-6 flex items-center justify-between">
            <div className="flex items-start gap-3">
              <div className="text-yellow-600 dark:text-yellow-400 text-xl">⭐</div>
              <div>
                <div className="font-semibold text-lg">Enable Discounts</div>
                <div className="text-sm text-gray-500">Activate percentage-based discounting</div>
              </div>
            </div>

            <input
              type="checkbox"
              className="toggle-ios"
              checked={form.discountEnabled}
              onChange={(e) =>
                setForm({
                  ...form,
                  discountEnabled: e.target.checked,
                  discountPercent: e.target.checked ? form.discountPercent : 0,
                })
              }
            />
          </div>

          {/* Discount Percentage */}
          {form.discountEnabled && (
            <div className="pl-10 flex items-center justify-between">
              <div className="font-medium">Discount (%)</div>
              <input
                type="number"
                className="border rounded-lg p-2 w-28 text-right bg-white dark:bg-neutral-800 shadow-sm"
                value={form.discountPercent}
                onChange={(e) =>
                  setForm({ ...form, discountPercent: Number(e.target.value) })
                }
              />
            </div>
          )}

          {/* Invoice Terms */}
          <div>
            <label className="border-t pt-6 font-semibold text-lg mb-2 block">Terms & Conditions</label>
            <textarea
              className="border rounded-lg p-3 w-full bg-white dark:bg-neutral-800 shadow-sm"
              rows={4}
              value={form.invoiceTerms ?? ""}
              onChange={(e) => setForm({ ...form, invoiceTerms: e.target.value })}
            />
          </div>

        </div>
      </div>

    </div>
  </div>
);

}
