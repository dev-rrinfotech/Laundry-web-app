import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Card } from "../../components/ui/card";
import { Pencil, Trash2, Plus } from "lucide-react";
import { parseJwt } from "../../auth/token";
import { motion } from "framer-motion";
import IconPicker from "../../components/IconPicker";
import { resolveIconPath } from "../../utils/resolveIconPath";


/* =======================================================================
   INTERFACES
======================================================================= */
interface Variant {
  id: number;
  name: string;
}

interface ServiceMaster {
  id: number;
  name: string;
  iconPath?: string | null;
  variants?: {
    variantId: number;
    variant: Variant;
  }[];
}

/* =======================================================================
   COMPONENT
======================================================================= */
export default function ServiceMasterPage() {
  const token = localStorage.getItem("authToken") || "";
  const decoded = token ? parseJwt(token) : null;

  if (!decoded?.branchId) return <div className="p-6">Invalid session</div>;
  const branchId = decoded.branchId;


  const queryClient = useQueryClient();

  /* ----------------------------- State ---------------------------- */
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ServiceMaster | null>(null);
  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    name: "",
    iconPath: "",
    variantIds: [] as number[],
  });

  /* ------------------------- Fetch Masters ------------------------- */
  const { data: masters = [] } = useQuery<ServiceMaster[]>({
    queryKey: ["serviceMaster", branchId],
    queryFn: async () => {
      const res = await api.get(`/admin/service-master/${branchId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
  });




  /* =======================================================================
     CREATE MASTER
  ======================================================================= */
  const createMaster = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name.trim(),
        iconPath: form.iconPath || null,
        variantIds: form.variantIds,
      };

      const res = await api.post(
        `/admin/service-master/${branchId}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["serviceMaster", branchId] });
      setShowModal(false);
      resetForm();
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || "Failed to create service");
    },
  });

  /* =======================================================================
     UPDATE MASTER
  ======================================================================= */
  const updateMaster = useMutation({
    mutationFn: async () => {
      if (!editing) return;

      const payload = {
        name: form.name.trim(),
        iconPath: form.iconPath || null,
        variantIds: form.variantIds,
      };

      const res = await api.put(
        `/admin/service-master/${branchId}/${editing.id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["serviceMaster", branchId] });
      setShowModal(false);
      setEditing(null);
      resetForm();
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || "Failed to update service");
    },
  });

  /* =======================================================================
     DELETE MASTER
  ======================================================================= */
  const deleteMaster = useMutation({
    mutationFn: async (id: number) => {
      return api.delete(
        `/admin/service-master/${branchId}/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["serviceMaster", branchId] });
    },
  });

  /* =======================================================================
     HELPERS
  ======================================================================= */
  const openAddModal = () => {
    setEditing(null);
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (m: ServiceMaster) => {
    setEditing(m);
    setForm({
      name: m.name,
      iconPath: m.iconPath || "",
      variantIds: m.variants?.map((v) => v.variantId) || [],
    });
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      alert("Please enter a service name");
      return;
    }

    const duplicate = masters.some(
      (x) =>
        x.name.toLowerCase() === form.name.trim().toLowerCase() &&
        x.id !== editing?.id
    );

    if (duplicate) {
      alert("Service name already exists!");
      return;
    }

    editing ? updateMaster.mutate() : createMaster.mutate();
  };

  const resetForm = () => {
    setForm({
      name: "",
      iconPath: "",
      variantIds: [],
    });
  };

  const filtered = masters.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase())
  );

  /* =======================================================================
     RENDER
  ======================================================================= */
  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Service Master</h1>

        <div className="flex items-center gap-2">
        <Button size="sm" onClick={openAddModal}>
          <Plus className="mr-2" /> Add Service
        </Button>

      </div>
      </div>

      {/* Search */}
      <Input
        placeholder="Search service..."
        className="w-64 mb-4"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Table */}
      <Card className="p-4">
        <table className="min-w-full border rounded-lg text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 border text-left">#</th>
              <th className="p-3 border text-left">Icon</th>
              <th className="p-3 border text-left">Service Name</th>
              <th className="p-3 border text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="p-4 text-center text-gray-500"
                >
                  No service found.
                </td>
              </tr>
            ) : (
              filtered.map((m, index) => (
                <motion.tr
                  key={m.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                  className="hover:bg-gray-50"
                >
                  <td className="p-3 border">{index + 1}</td>

                  {/* Icon */}
                <td className="p-3 border">
                  {m.iconPath ? (
                    <img
                      src={
                        m.iconPath.startsWith("http")
                          ? m.iconPath
                          : m.iconPath.startsWith("/")
                          ? `${import.meta.env.VITE_API_URL}${m.iconPath}`
                          : resolveIconPath(m.iconPath) || undefined
                      }
                      onError={(e) => {
                          console.log("IMAGE LOAD ERROR:", m.iconPath);
                          (e.currentTarget as HTMLImageElement).src =
                            m.iconPath?.startsWith("http")
                              ? m.iconPath!
                              : resolveIconPath(m.iconPath ?? null) || "";
                        }}


                    
                      className="w-8 h-8 rounded object-contain"
                    />
                  ) : (
                    <div className="w-8 h-8 bg-gray-100 rounded grid place-items-center text-xs">
                      S
                    </div>
                  )}
                </td>



                  {/* Name */}
                  <td className="p-3 border capitalize">{m.name}</td>


                  {/* Actions */}
                  <td className="p-3 border text-right">
                    <Pencil
                      className="w-4 h-4 text-blue-600 cursor-pointer inline mr-3"
                      onClick={() => openEditModal(m)}
                    />

                    <Trash2
                      className="w-4 h-4 text-red-600 cursor-pointer inline"
                      onClick={() => {
                        if (confirm("Delete service?")) {
                          deleteMaster.mutate(m.id);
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
            className="bg-white w-full max-w-xl rounded-xl shadow-xl p-6"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            <h3 className="text-lg font-semibold mb-4">
              {editing ? "Edit Service" : "Add Service"}
            </h3>

            <div className="grid gap-4">
              {/* Service Name */}
              <Input
                placeholder="Service name"
                value={form.name}
                onChange={(e) =>
                  setForm((s) => ({ ...s, name: e.target.value }))
                }
              />

              {/* Icon Picker */}
              <div>
                <label className="text-sm font-medium">Icon</label>
                <IconPicker
                  mode="service"
                  selected={
                    form.iconPath
                      ? { type: "upload", value: form.iconPath }
                      : null
                  }
                  onSelectDefault={(key) =>
                    setForm((s) => ({ ...s, iconPath: key }))
                  }
                  onUpload={async (file) => {
                    const fd = new FormData();
                    fd.append("file", file);

                    const res = await api.post("/upload", fd, {
                      headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "multipart/form-data",
                      },
                    });

                    if (res.data?.url) {
                      setForm((s) => ({ ...s, iconPath: res.data.url }));
                    }
                  }}
                />
              </div>



              {/* Buttons */}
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
                  {editing ? "Save Changes" : "Add Service"}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
