import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Card } from "../../components/ui/card";
import { Pencil, Trash2, Plus } from "lucide-react";
import { parseJwt } from "../../auth/token";
import { motion } from "framer-motion";

interface Variant {
  id: number;
  name: string;
}

export default function VariantMasterPage() {
  const token = localStorage.getItem("authToken") || "";
  const decoded = token ? parseJwt(token) : null;

  if (!decoded?.branchId) return <div className="p-6">Invalid session</div>;
  const branchId = decoded.branchId;

  const queryClient = useQueryClient();

  // UI state
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Variant | null>(null);
  const [form, setForm] = useState({ name: "" });
  const [search, setSearch] = useState("");

  /* ----------------------- Fetch Variants ----------------------- */
  const { data: variants = [] } = useQuery<Variant[]>({
    queryKey: ["variants", branchId],
    queryFn: async () => {
      const res = await api.get(`/admin/variant-master/${branchId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
  });

  /* ----------------------- Create Variant ----------------------- */
  const createVariant = useMutation({
    mutationFn: async () => {
      const payload = { name: form.name.trim() };
      const res = await api.post(
        `/admin/variant-master/${branchId}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["variants", branchId] });
      setShowModal(false);
      setForm({ name: "" });
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || "Failed to create variant");
    },
  });

  /* ----------------------- Update Variant ----------------------- */
  const updateVariant = useMutation({
    mutationFn: async () => {
      if (!editing) return;

      const payload = { name: form.name.trim() };
      const res = await api.put(
        `/admin/variant-master/${branchId}/${editing.id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["variants", branchId] });
      setShowModal(false);
      setEditing(null);
      setForm({ name: "" });
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || "Failed to update variant");
    },
  });

  /* ----------------------- Delete Variant ----------------------- */
  const deleteVariant = useMutation({
    mutationFn: async (id: number) => {
      return api.delete(`/admin/variant-master/${branchId}/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["variants", branchId] });
    },
  });

  /* ----------------------- Handlers ----------------------- */
  const openAddModal = () => {
    setEditing(null);
    setForm({ name: "" });
    setShowModal(true);
  };

  const openEditModal = (v: Variant) => {
    setEditing(v);
    setForm({ name: v.name });
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      alert("Please enter a variant name");
      return;
    }

    const exists = variants.some(
      (v) => v.name.toLowerCase() === form.name.trim().toLowerCase() && v.id !== editing?.id
    );

    if (exists) {
      alert("Variant name already exists in this branch!");
      return;
    }

    editing ? updateVariant.mutate() : createVariant.mutate();
  };

  const filtered = variants.filter((v) =>
    v.name.toLowerCase().includes(search.toLowerCase())
  );

  /* ----------------------- Render ----------------------- */
  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Variant Master</h1>

        <Button size="sm" onClick={openAddModal}>
          <Plus className="mr-2" /> Add Variant
        </Button>
      </div>

      {/* Search */}
      <Input
        placeholder="Search variants..."
        className="mb-4 w-64"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Table */}
      <Card className="p-4">
        <table className="min-w-full border rounded-lg text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 border text-left">#</th>
              <th className="p-3 border text-left">Variant Name</th>
              <th className="p-3 border text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={3} className="p-4 text-center text-gray-500">
                  No variant entries found.
                </td>
              </tr>
            ) : (
              filtered.map((v, index) => (
                <motion.tr
                  key={v.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                  className="hover:bg-gray-50"
                >
                  <td className="p-3 border">{index + 1}</td>
                  <td className="p-3 border capitalize">{v.name}</td>

                  <td className="p-3 border text-right">
                    <Pencil
                      className="w-4 h-4 text-blue-600 cursor-pointer inline mr-3"
                      onClick={() => openEditModal(v)}
                    />
                    <Trash2
                      className="w-4 h-4 text-red-600 cursor-pointer inline"
                      onClick={() => {
                        if (confirm("Delete variant?")) {
                          deleteVariant.mutate(v.id);
                        }
                      }}
                    />
                  </td>
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <motion.div
            className="bg-white w-full max-w-md rounded-xl shadow-xl p-6"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            <h3 className="text-lg font-semibold mb-4">
              {editing ? "Edit Variant" : "Add Variant"}
            </h3>

            <div className="grid gap-4">
              <Input
                placeholder="Variant Name"
                value={form.name}
                onChange={(e) => setForm({ name: e.target.value })}
              />

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowModal(false);
                    setEditing(null);
                  }}
                >
                  Cancel
                </Button>

                <Button onClick={handleSave}>
                  {editing ? "Save Changes" : "Add Variant"}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
