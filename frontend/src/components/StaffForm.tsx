// src/components/StaffForm.tsx
import { useState } from "react";
import type { User } from "../auth/token";
import { parseJwt } from "../auth/token";



interface Props {
  initial?: User;
  onSave: (data: any) => Promise<void> | void;
  onCancel: () => void;
  saving: boolean;
}

type Field = {
  label: string;
  name: string;
  type: string;
  required?: boolean;
  readOnly?: boolean;
};

export default function StaffForm({ initial, onSave, onCancel, saving }: Props) {
  const token = localStorage.getItem("token");
  const decoded = token ? parseJwt(token) : null;

  const [form, setForm] = useState({
    name: initial?.name || "",
    username: initial?.username || "",
    email: initial?.email || "",
    phone: initial?.phone || "",
    password: "",
    employeeId: initial?.staffProfile?.employeeId || "",
    shift: initial?.staffProfile?.shift || "",
    branchId: decoded?.branchId || "",
    role: initial?.role || "staff",
  });

  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.username || !form.role || !form.shift) {
      setError("Please fill all required fields");
      return;
    }
    setError(null);
    try {
      await onSave(form);
    } catch (err: any) {
      if (err.response?.data?.error) setError(err.response.data.error);
      else setError("Unexpected error occurred. Try again.");
    }
  };

  const fields: Field[] = [
    { label: "Name", name: "name", type: "text", required: true },
    { label: "Username", name: "username", type: "text", required: true },
    { label: "Email", name: "email", type: "email" },
    { label: "Phone", name: "phone", type: "text" },
    ...(initial ? [] : [{ label: "Password", name: "password", type: "password", required: true }]),
    { label: "Employee ID", name: "employeeId", type: "text" },
    { label: "Branch ID", name: "branchId", type: "text", readOnly: true},
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-8 relative">
        <h2 className="text-2xl font-semibold mb-6">{initial ? "Edit Staff" : "Add Staff"}</h2>

        {error && <div className="bg-red-100 text-red-700 px-4 py-2 rounded-md mb-5">{error}</div>}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {fields.map((field, idx) => (
            <div key={idx} className="relative">
              <input
                name={field.name}
                type={field.type}
                value={form[field.name as keyof typeof form]}
                onChange={handleChange}
                required={field.required}
                readOnly={field.readOnly}
                placeholder=" "
                className="peer w-full border-b-2 border-gray-300 dark:border-gray-700 bg-transparent py-3 px-2 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-indigo-500 transition"
              />
              <label
                className={`absolute left-1 text-gray-500 dark:text-gray-400 text-sm transition-all
                  ${
                    form[field.name as keyof typeof form]
                      ? "-top-1 text-indigo-500 text-sm"
                      : "top-2.5 text-gray-400 text-base"
                  } peer-focus:-top-1 peer-focus:text-indigo-500 peer-focus:text-sm`}
              >
                {field.label}
              </label>
            </div>
          ))}

          {/* Shift Dropdown */}
          <div className="relative">
            <select
              name="shift"
              value={form.shift}
              onChange={handleChange}
              className="peer w-full border-b-2 border-gray-300 dark:border-gray-700 bg-transparent py-3 px-2 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-indigo-500 transition"
              required
            >
              <option value="" disabled hidden></option>
              <option value="Morning">Morning</option>
              <option value="Evening">Evening</option>
              <option value="Night">Night</option>
            </select>
            <label
              className={`absolute left-1 text-gray-500 dark:text-gray-400 text-sm transition-all
                ${form.shift ? "-top-1 text-indigo-500 text-sm" : "top-2.5 text-gray-400 text-base"} peer-focus:-top-1 peer-focus:text-indigo-500 peer-focus:text-sm`}
            >
              Shift
            </label>
          </div>

          {/* Role Dropdown */}
          <div className="relative">
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className="peer w-full border-b-2 border-gray-300 dark:border-gray-700 bg-transparent py-3 px-2 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-indigo-500 transition"
              required
            >
              <option value="" disabled hidden></option>
              <option value="staff">Staff</option>
              <option value="driver">Driver</option>
              <option value="admin">Admin</option>
            </select>
            <label
              className={`absolute left-1 text-gray-500 dark:text-gray-400 text-sm transition-all
                ${form.role ? "-top-1 text-indigo-500 text-sm" : "top-2.5 text-gray-400 text-base"} peer-focus:-top-1 peer-focus:text-indigo-500 peer-focus:text-sm`}
            >
              Role
            </label>
          </div>

          {/* Action Buttons */}
          <div className="sm:col-span-2 flex justify-end gap-3 mt-4 sticky bottom-0 bg-white dark:bg-gray-900 pt-4 pb-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2 rounded-md border bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
