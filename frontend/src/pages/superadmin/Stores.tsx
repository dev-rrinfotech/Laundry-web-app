import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api";
import { Plus, Eye } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { useNavigate } from "react-router-dom";

/* ================= TYPES ================= */

type Store = {
  id: number;
  name: string;
  code?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  gstNumber?: string | null;
  isActive: boolean;
  createdAt: string;
};

type StoreListResponse = {
  data: Store[];
  total: number;
  nextStoreCode?: string;
};

/* ================= COMPONENT ================= */

export default function Stores() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  /* Pagination */
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [goToPage, setGoToPage] = useState<string>("");

  /* Modal */
  const [open, setOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<Store | null>(null);

  /* ================= FETCH STORES ================= */

  const {
    data,
    isLoading,
  } = useQuery<StoreListResponse>({
    queryKey: ["superadmin-stores", page, pageSize],
    queryFn: async (): Promise<StoreListResponse> => {
      const res = await api.get("/superadmin/stores", {
        params: { page, pageSize },
      });
      return res.data as StoreListResponse;
    },
    placeholderData: (prev) => prev, 
  });

  const stores: Store[] = data?.data ?? [];
  const totalRecords: number = data?.total ?? 0;
  const nextStoreCode: string | undefined = data?.nextStoreCode;

  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));

  /* ================= MUTATIONS ================= */

  const saveStore = useMutation({
    mutationFn: async (payload: Partial<Store>) => {
      if (editing) {
        return api.put(`/superadmin/stores/${editing.id}`, payload);
      }
      return api.post("/superadmin/stores", payload);
    },
    onSuccess: () => {
      toast.success("Store saved successfully");
      queryClient.invalidateQueries({
        queryKey: ["superadmin-stores"],
      });
      setOpen(false);
      setEditing(null);
    },
  });

  const toggleStatus = useMutation({
    mutationFn: async (store: Store) => {
      return api.patch(`/superadmin/stores/${store.id}/status`, {
        isActive: !store.isActive,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["superadmin-stores"],
      });
    },
  });

  /* ================= HANDLERS ================= */

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;

    saveStore.mutate({
      name: (form.elements.namedItem("name") as HTMLInputElement).value,
      email:
        (form.elements.namedItem("email") as HTMLInputElement)?.value || null,
      phone:
        (form.elements.namedItem("phone") as HTMLInputElement)?.value || null,
      address:
        (form.elements.namedItem("address") as HTMLTextAreaElement)?.value ||
        null,
      gstNumber:
        (form.elements.namedItem("gstNumber") as HTMLInputElement)?.value ||
        null,
    });
  };

  const handleGoToPage = () => {
    const p = Number(goToPage);
    if (!Number.isNaN(p) && p >= 1 && p <= totalPages) {
      setPage(p);
      setGoToPage("");
    }
  };

  /* ================= RENDER ================= */

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Stores</h1>

        <Button size = "sm" onClick={() => setOpen(true)}>
          <Plus size={16} /> New Store
        </Button>
      </div>

      {/* TABLE */}
      <div className="bg-white border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 text-left">#</th>
              <th className="p-3 text-left">Code</th>
              <th className="p-3 text-left">Store Name</th>
              <th className="p-3 text-left">Email</th>
              <th className="p-3 text-left">Phone</th>
              <th className="p-3 text-center">Status</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>

          <tbody>
            {!isLoading &&
              stores.map((s: Store, idx: number) => (
                <tr
                  key={s.id}
                  className={`border-t hover:bg-gray-50 ${
                    !s.isActive ? "opacity-60" : ""
                  }`}
                >
                  <td className="p-3 text-left">
                    {(page - 1) * pageSize + idx + 1}
                  </td>

                  <td className="p-3 text-left font-mono text-xs">
                    {s.code ?? "-"}
                  </td>

                  <td className="p-3 text-left font-medium">
                    {s.name}
                  </td>

                  <td className="p-3 text-left">
                    {s.email ?? "-"}
                  </td>

                  <td className="p-3 text-left">
                    {s.phone ?? "-"}
                  </td>

                  {/* STATUS */}
                  <td className="p-3 text-center">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        s.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {s.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  {/* ACTION */}
                  <td className="p-3 text-center">
                    <Button
                      size="sm"
                      variant="outline"
                      title="View Store"
                      onClick={() =>
                        navigate(`/superadmin/stores/${s.id}`)
                      }
                    >
                      <Eye size={16} />
                    </Button>
                  </td>
                </tr>
              ))}
          </tbody>

        </table>
      </div>

      {/* PAGINATION — already validated by you */}
      {/* (your existing pagination JSX stays exactly the same) */}

      {/* MODAL */}
      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <form
            onSubmit={handleSubmit}
            className="bg-white p-6 rounded-lg w-[450px] space-y-4"
          >
            <h2 className="text-lg font-semibold">
              {editing ? "Edit Store" : "Create Store"}
            </h2>

            {!editing && (
              <div className="text-sm text-gray-600">
                Store Code:{" "}
                <span className="font-mono">
                  {nextStoreCode ?? "—"}
                </span>
              </div>
            )}

            <Input name="name" required placeholder="Store Name" />
            <Input name="email" placeholder="Email" />
            <Input name="phone" placeholder="Phone" />
            <textarea
              name="address"
              placeholder="Address"
              className="w-full border rounded p-2"
              rows={2}
            />
            <Input name="gstNumber" placeholder="GST Number" />

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOpen(false);
                  setEditing(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
