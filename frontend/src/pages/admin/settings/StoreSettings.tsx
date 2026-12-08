import { useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "../../../api/index";
import { useState, useEffect } from "react";
import { Button } from "../../../components/ui/button";
import { resolveIconPath } from "../../../utils/resolveIconPath";
import toast from "react-hot-toast";

export default function StoreSettings() {
  const { branchId } = useParams();
  const token = localStorage.getItem("authToken") || "";

  const { data, isLoading } = useQuery({
    queryKey: ["storeSettings", branchId],
    queryFn: async () => {
      const res = await api.get(`/admin/settings/${branchId}/store`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
  });

  const [form, setForm] = useState({
    name: "",
    email:"",
    phonePrimary: "",
    phoneSecondary: "",
    address: "",
    openingTime: "",
    closingTime: "",
    gstNumber: "",
    logo: "",
  });

  const updateMutation = useMutation({
    mutationFn: async () =>
      api.put(`/admin/settings/${branchId}/store`, form, {
        headers: { Authorization: `Bearer ${token}` },
      }),
       onSuccess: () => {
       toast.success(
        `Settings saved successfully`
      );
    },
    onError: (err: any) => {
      toast.error(err.message || err.response?.data?.error || "Failed to save settings");
    },
  });

  // Prefill from DB
  useEffect(() => {
    if (data && form.name === "") {
      setForm({
        name: data.name || "",
        email: data.email || "",
        phonePrimary: data.phone || "",
        phoneSecondary: data.secondaryPhone || "",
        address: data.address || "",
        openingTime: data.openingTime || "",
        closingTime: data.closingTime || "",
        gstNumber: data.gstNumber || "",
        logo: data.logo || "",
      });
    }
  }, [data]);

  const handleLogoChange = async (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    const res = await api.post("/upload", formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    });

    // Save ONLY URL here
    setForm({ ...form, logo: res.data.url });
  };



  if (isLoading) return <div className="p-6">Loading...</div>;

return (
  <div className="p-6 max-w-3xl mx-auto text-gray-900 dark:text-gray-100">

    {/* HEADER + SAVE BUTTON */}
    <div className="flex justify-between items-center mb-8">
      <h1 className="text-2xl font-bold tracking-tight">Store Information</h1>

      <Button className="px-6" onClick={() => updateMutation.mutate()}>
        Save Store Info
      </Button>
    </div>

    <div className="space-y-10">

      {/* ------------------------------------------------ */}
      {/* SECTION: STORE LOGO */}
      {/* ------------------------------------------------ */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Brand & Identity</h2>

        <div className="
          rounded-2xl border backdrop-blur-sm 
          bg-white/70 dark:bg-neutral-900/60 
          shadow-[0_4px_12px_rgba(0,0,0,0.08)]
          hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]
          transition-all duration-300
          p-6 space-y-6
        ">

          {/* Store Name */}
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Store Name</div>
            </div>

            <input
              className="border p-2 rounded-lg w-64 text-right bg-white dark:bg-neutral-800 shadow-sm"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="flex items-start gap-4">

           

            <div className="flex-1">
              <div className="font-medium mb-1">Store Logo</div>
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 border rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center shadow">
                  {form.logo ? (
                    <img src={resolveIconPath(form.logo) ||""} alt="Logo" className="object-cover w-full h-full" />
                  ) : (
                    <span className="text-gray-400 text-xs">No Logo</span>
                  )}
                </div>

                <input type="file" accept="image/*" onChange={handleLogoChange} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ */}
      {/* SECTION: STORE BASIC DETAILS */}
      {/* ------------------------------------------------ */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Contact Details</h2>

        <div className="
          rounded-2xl border backdrop-blur-sm 
          bg-white/70 dark:bg-neutral-900/60 
          shadow-[0_4px_12px_rgba(0,0,0,0.08)]
          hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]
          transition-all duration-300
          p-6 space-y-6
        ">



          {/* Email */}
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Email</div>
              <div className="text-sm text-gray-500">Used for invoices & notifications</div>
            </div>

            <input
              className="border p-2 rounded-lg w-64 text-right bg-white dark:bg-neutral-800 shadow-sm"
              value={form.email || ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          {/* Primary Phone */}
          <div className="border-t pt-6 flex items-center justify-between">
            <div>
              <div className="font-medium">Primary Phone</div>
              <div className="text-sm text-gray-500">Main contact number</div>
            </div>

            <input
              className="border p-2 rounded-lg w-64 text-right bg-white dark:bg-neutral-800 shadow-sm"
              value={form.phonePrimary}
              onChange={(e) => setForm({ ...form, phonePrimary: e.target.value })}
            />
          </div>

          {/* Secondary Phone */}
          <div className="border-t pt-6 flex items-center justify-between">
            <div>
              <div className="font-medium">Secondary Phone</div>
              <div className="text-sm text-gray-500">Optional alternate contact</div>
            </div>

            <input
              className="border p-2 rounded-lg w-64 text-right bg-white dark:bg-neutral-800 shadow-sm"
              value={form.phoneSecondary}
              onChange={(e) => setForm({ ...form, phoneSecondary: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ */}
      {/* SECTION: GST & ADDRESS */}
      {/* ------------------------------------------------ */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Billing Details</h2>

        <div className="
          rounded-2xl border backdrop-blur-sm 
          bg-white/70 dark:bg-neutral-900/60 
          shadow-[0_4px_12px_rgba(0,0,0,0.08)]
          hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]
          transition-all duration-300
          p-6 space-y-6
        ">

          {/* GST Number */}
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">GST Number</div>
              <div className="text-sm text-gray-500">Displayed on invoices</div>
            </div>

            <input
              className="border p-2 rounded-lg w-64 text-right bg-white dark:bg-neutral-800 shadow-sm"
              value={form.gstNumber}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
            />
          </div>

          {/* Address */}
          <div className="border-t pt-6">
            <div className="font-medium mb-1">Store Address</div>
            <textarea
              className="border p-3 rounded-lg w-full bg-white dark:bg-neutral-800 shadow-sm"
              rows={3}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ */}
      {/* SECTION: BUSINESS HOURS */}
      {/* ------------------------------------------------ */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Business Hours</h2>

        <div className="
          rounded-2xl border backdrop-blur-sm 
          bg-white/70 dark:bg-neutral-900/60 
          shadow-[0_4px_12px_rgba(0,0,0,0.08)]
          hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]
          transition-all duration-300
          p-6 space-y-6
        ">

          {/* Opening Time */}
          <div className="flex items-center justify-between">
            <div className="font-medium">Opening Time</div>

            <input
              type="time"
              className="border p-2 rounded-lg w-40 text-right bg-white dark:bg-neutral-800 shadow-sm"
              value={form.openingTime}
              onChange={(e) => setForm({ ...form, openingTime: e.target.value })}
            />
          </div>

          {/* Closing Time */}
          <div className="border-t pt-6 flex items-center justify-between">
            <div className="font-medium">Closing Time</div>

            <input
              type="time"
              className="border p-2 rounded-lg w-40 text-right bg-white dark:bg-neutral-800 shadow-sm"
              value={form.closingTime}
              onChange={(e) => setForm({ ...form, closingTime: e.target.value })}
            />
          </div>
        </div>
      </div>

    </div>
  </div>
);

}
