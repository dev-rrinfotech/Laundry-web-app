import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../../api";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Pencil, Trash2, Plus, Eye } from "lucide-react";
import toast from "react-hot-toast";
import { resolveIconPath } from "../../utils/resolveIconPath";

/* ================= TYPES ================= */

type Store = {
  id: number;
  name: string;
  code?: string;
  email?: string;
  phone?: string;
  address?: string;
  gstNumber?: string;
  logo?: string | null;
  isActive: boolean;
  createdAt: string;
};

type Branch = {
  id: number;
  name: string;
  address: string;
  code?: string;
  phone?: string;
  isActive: boolean;
};

type StoreResponse = {
  store: Store;
  branchCount: number;
};

type BranchListResponse = {
  data: Branch[];
  total: number;
};

/* ================= COMPONENT ================= */

export default function StoreDetails() {
  const { storeId } = useParams<{ storeId: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  if (!storeId) {
    return <div className="p-6">Invalid Store</div>;
  }

  /* Pagination + Search */
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<Store | null>(null);
  const [branchOpen, setBranchOpen] = useState(false);
  const [branchForm, setBranchForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });


  /* ================= FETCH STORE ================= */

  const { data: storeData } = useQuery<StoreResponse>({
    queryKey: ["store-details", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const res = await api.get(`/superadmin/stores/${storeId}`);
      return res.data;
    },
  });

  const { data: branchCodeData } = useQuery<{ nextBranchCode: string }>({
  queryKey: ["next-branch-code", storeId],
  enabled: branchOpen,
  queryFn: async () => {
    const res = await api.get(
      `/superadmin/stores/${storeId}/branches/next-code`
    );
    return res.data;
  },
});


  /* ================= FETCH BRANCHES ================= */

  const { data: branchData, isLoading } = useQuery<BranchListResponse>({
    queryKey: ["store-branches", storeId, page, pageSize, search],
    enabled: !!storeId,
    queryFn: async () => {
      const res = await api.get(
        `/superadmin/stores/${storeId}/branches`,
        { params: { page, pageSize, search } }
      );
      return res.data;
    },
    placeholderData: (prev) => prev,
  });

  const branches = branchData?.data ?? [];
  const totalBranches = branchData?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalBranches / pageSize));

  /* ================= MUTATIONS ================= */

  const createBranch = useMutation({
  mutationFn: async () =>
    api.post(`/superadmin/branches/${storeId}/branches`, branchForm),
  onSuccess: () => {
    toast.success("Branch created");
    setBranchOpen(false);
    setBranchForm({ name: "", phone: "", email: "", address: "" });
    qc.invalidateQueries({ queryKey: ["store-branches", storeId] });
    qc.invalidateQueries({ queryKey: ["store-details", storeId] });
  },
});


  const deleteBranch = useMutation({
    mutationFn: async (branchId: number) =>
      api.patch(`/superadmin/branches/${branchId}/status`, {
        isActive: false,
      }),
    onSuccess: () => {
      toast.success("Branch deactivated");
      qc.invalidateQueries({
        queryKey: ["store-branches", storeId],
      });
    },
  });

  const updateStore = useMutation({
    mutationFn: async (payload: Partial<Store>) =>
      api.put(`/superadmin/stores/${storeId}`, payload),
    onSuccess: () => {
      toast.success("Store updated successfully");
      setEditOpen(false);
      qc.invalidateQueries({ queryKey: ["store-details", storeId] });
    },
  });


  const toggleStoreStatus = useMutation({
  mutationFn: async (isActive: boolean) =>
    api.patch(`/superadmin/stores/${storeId}/status`, { isActive }),
  onSuccess: () => {
    toast.success("Store status updated");
    qc.invalidateQueries({ queryKey: ["store-details", storeId] });
    qc.invalidateQueries({ queryKey: ["superadmin-stores"] }); // refresh store list
  },
});

function absoluteLogoUrl(path: string | null): string | null {
  if (!path) return null;

  const resolved = resolveIconPath(path);  
  if (!resolved) return null;

  // Case 1: Already a full URL → return as-is
  if (resolved.startsWith("http://") || resolved.startsWith("https://")) {
    return resolved;
  }

  // Case 2: Avoid double prefix (path might contain domain accidentally)
  if (resolved.includes("localhost:4000")) {
    return resolved;
  }

  // Case 3: Relative path → prepend backend server origin
  return `${import.meta.env.VITE_APP_API_URL}${resolved.startsWith("/") ? "" : "/"}${resolved}`;
}

  /* ================= RENDER ================= */

  return (
    <div className="space-y-6">

      {/* ================= HEADER ================= */}
      <div className="flex items-start justify-between">
        <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2">
        {storeData?.store.logo && (
        <img
            src={absoluteLogoUrl(storeData.store.logo) || ""}
            alt="Store Logo"
            className="w-[58px] mb-[3px]"
        />
        )}
        {storeData?.store.name}
        </h1>
          <p className="text-sm text-gray-500 flex items-center gap-2">
            {storeData?.store.code}
            <span
                className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                storeData?.store.isActive
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
            >
                {storeData?.store.isActive ? "Active" : "Inactive"}
            </span>
            </p>

        </div>


        <div className="flex gap-2">
        <Button
            variant="outline"
            size="sm"
            onClick={() => {
            setForm(storeData!.store);
            setEditOpen(true);
            }}
        >
            <Pencil size={16} /> Edit Store
        </Button>

        {/* STORE STATUS TOGGLE */}
        {storeData?.store.isActive ? (
            <Button
            size="sm"
            variant="destructive"
            onClick={() => {
                if (
                confirm(
                    "Are you sure you want to deactivate this store? All branches will be inaccessible."
                )
                ) {
                toggleStoreStatus.mutate(false);
                }
            }}
            >
            Inactivate
            </Button>
        ) : (
            <Button
            size="sm"
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={() => {
                toggleStoreStatus.mutate(true);
            }}
            >
            Activate
            </Button>
        )}

        <Button
        size="sm"
        disabled={!storeData?.store.isActive}
        title={
            storeData?.store.isActive
            ? "Create a new branch"
            : "Activate the store to create branches"
        }
        onClick={() => setBranchOpen(true)}
        >
        <Plus size={16} /> Create Branch
        </Button>



        </div>

      </div>
      {branchOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg w-[480px] p-6 space-y-4">

            <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold">Create Branch</h2>
                <button onClick={() => setBranchOpen(false)}>✕</button>
            </div>

            <div className="text-sm text-gray-600">
                Branch Code:{" "}
                <span className="font-mono font-medium">
                {branchCodeData?.nextBranchCode || "Loading..."}
                </span>
            </div>

            <Input
                placeholder="Branch Name"
                value={branchForm.name}
                onChange={(e) =>
                setBranchForm({ ...branchForm, name: e.target.value })
                }
            />

            <Input
                placeholder="Phone"
                value={branchForm.phone}
                onChange={(e) =>
                setBranchForm({ ...branchForm, phone: e.target.value })
                }
            />

            <Input
                placeholder="Email"
                value={branchForm.email}
                onChange={(e) =>
                setBranchForm({ ...branchForm, email: e.target.value })
                }
            />

            <textarea
                placeholder="Address"
                className="w-full border rounded p-2"
                rows={2}
                value={branchForm.address}
                onChange={(e) =>
                setBranchForm({ ...branchForm, address: e.target.value })
                }
            />

            <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setBranchOpen(false)}>
                Cancel
                </Button>

                <Button
                disabled={!branchForm.name}
                onClick={() => createBranch.mutate()}
                >
                Create
                </Button>
            </div>
            </div>
        </div>
        )}


      {/* ================= EDIT STORE MODAL ================= */}
      {editOpen && form && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-[520px] p-6 space-y-4">

            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Edit Store</h2>
              <button onClick={() => setEditOpen(false)}>✕</button>
            </div>

            <div className="text-sm text-gray-600">
              Store Code: <span className="font-mono">{form.code}</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Store Name"
              />

              <Input
                value={form.email ?? ""}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                placeholder="Email"
              />

              <Input
                value={form.phone ?? ""}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
                placeholder="Phone"
              />

              <Input
                value={form.gstNumber ?? ""}
                onChange={(e) =>
                  setForm({ ...form, gstNumber: e.target.value })
                }
                placeholder="GST Number"
              />

              <textarea
                value={form.address ?? ""}
                onChange={(e) =>
                  setForm({ ...form, address: e.target.value })
                }
                placeholder="Address"
                className="col-span-2 border rounded p-2"
              />
            </div>

            <div className="text-sm text-gray-500">
              Created On: {new Date(form.createdAt).toLocaleString()}
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </Button>

              <Button
                onClick={() =>
                  updateStore.mutate({
                    name: form.name,
                    email: form.email,
                    phone: form.phone,
                    address: form.address,
                    gstNumber: form.gstNumber,
                  })
                }
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= STORE INFO ================= */}
      <div className="grid grid-cols-2 gap-4 bg-white border rounded-lg p-4 text-sm">
        <div><b>Email:</b> {storeData?.store.email || "-"}</div>
        <div><b>Phone:</b> {storeData?.store.phone || "-"}</div>
        <div><b>Address:</b> {storeData?.store.address || "-"}</div>
        <div><b>GST:</b> {storeData?.store.gstNumber || "-"}</div>
        <div><b>Total Branches:</b> {storeData?.branchCount}</div>
        <div>
            <b>Created on:</b>{" "}
            {storeData?.store.createdAt
                ? new Date(storeData.store.createdAt).toLocaleString()
                : "-"}
            </div>
      </div>

      {/* ================= BRANCH LIST ================= */}
      <div className="bg-white border rounded-lg p-4 space-y-4">

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Branches</h2>
          <Input
            placeholder="Search branch..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-64"
          />
        </div>

        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 text-left">#</th>
              <th className="p-3 text-left">Code</th>
              <th className="p-3 text-left">Branch Name</th>
              <th className="p-3 text-center">Address</th>
              <th className="p-3 text-center">Status</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>

          <tbody>
            {!isLoading &&
              branches.map((b, idx) => (
                <tr key={b.id} className="border-t hover:bg-gray-50">
                  <td className="p-3">
                    {(page - 1) * pageSize + idx + 1}
                  </td>
                  <td className="p-3">{b.code || "-"}</td>
                  <td className="p-3">{b.name}</td>
                  <td className="p-3">
                    <div className="line-clamp-2">
                      {b.address}
                    </div>
                  </td>
                  <td className="p-3 text-center">
                    <span
                      className={`px-3 py-1 rounded-full text-xs ${
                        b.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {b.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td className="p-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(`/superadmin/branches/${b.id}`)
                      }
                    >
                      <Eye size={16} />
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (confirm("Deactivate this branch?")) {
                          deleteBranch.mutate(b.id);
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>

        {/* ================= PAGINATION ================= */}
        <div className="flex justify-between items-center mt-4 text-sm">
          <div className="flex gap-2">
            <span>Show</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="border rounded px-2 py-1"
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div>
            Showing{" "}
            <b>{Math.min((page - 1) * pageSize + 1, totalBranches)}</b>
            –
            <b>{Math.min(page * pageSize, totalBranches)}</b> of{" "}
            <b>{totalBranches}</b>
          </div>

          <div className="flex gap-1">
            <Button
              size="sm"
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Prev
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
