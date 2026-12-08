// src/pages/admin/ServiceManagement.tsx
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api";
import { Button } from "../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../../components/ui/dropdown-menu";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Plus, MoreVertical, Pencil, Trash2, ImageIcon } from "lucide-react";
import IconPicker from "../../components/IconPicker";
import { parseJwt } from "../../auth/token";
import { resolveIconPath } from "../../utils/resolveIconPath";
import { useCurrency } from "../../hooks/useCurrency";
import { capitalize } from "../../utils/capitalize";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

/* -------------------- Types -------------------- */
interface Item {
  id: number;
  itemId: string;
  storeId?: number;
  branchId?: number;
  name: string;
  description?: string;
  iconPath?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  services?: ItemService[];
}

interface ItemService {
  id: number;
  serviceId: string;
  name: string;
  key?: string;
  price: number;
  iconPath?: string | null;
  isActive?: boolean;
  variantId?: number | null;  
}


interface ServiceMaster {
  id: number;
  name: string;
  iconPath?: string | null;
  branchId: number;
  originalSerial: number;
}

interface VariantMaster {
  id: number;
  name: string;
  branchId: number;
}

interface ServiceFormMasterState {
  masterId: string;
  useVariant: boolean;
  variantId: string;
}

interface ServiceFormAddState {
  price: string;
  iconSource: { type: "default" | "upload"; value: string } | null;
}

/* -------------------- ServiceCard component -------------------- */
function ServiceCard({
  svc,
  currencySymbol,
  onEdit,
  onDelete,
}: {
  svc: ItemService;
  currencySymbol?: string;
  onEdit: (s: ItemService) => void;
  onDelete: (id: number) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <motion.div
      layout
      whileHover={menuOpen ? undefined : { scale: 1.02, y: -3 }}
      transition={{ type: "spring", stiffness: 220, damping: 18 }}
      className="border rounded-lg p-3 relative shadow-sm bg-white"
    >
      <div className="absolute bottom-1 right-2 z-20" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu onOpenChange={(open: boolean) => setMenuOpen(open)}>
          <DropdownMenuTrigger asChild>
            <button className="p-1 rounded hover:bg-gray-100">
              <MoreVertical size={14} />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="rounded-md shadow-md">
            <DropdownMenuItem
              onClick={() => {
                onEdit(svc);
              }}
            >
              <Pencil size={14} className="mr-2" /> Edit Service
            </DropdownMenuItem>

            <DropdownMenuItem
              className="text-red-600"
              onClick={() => {
                if (confirm("Delete this service?")) onDelete(svc.id);
              }}
            >
              <Trash2 size={14} className="mr-2" /> Delete Service
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-center gap-3">
        {svc.iconPath ? (
          <img
            src={resolveIconPath(svc.iconPath) || ""}
            className="w-10 h-10 object-contain rounded"
            alt={svc.name}
          />
        ) : (
          <div className="w-10 h-10 bg-gray-100 grid place-items-center rounded">
            <ImageIcon className="w-5 h-5 text-gray-400" />
          </div>
        )}

        <div className="flex-1">
          <p className="text-xs text-gray-500">#{svc.serviceId}</p>
          <p className="font-semibold text-sm">{capitalize(svc.name)}</p>
          <p className="text-xs text-gray-600">
            {currencySymbol}
            {svc.price}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

/* -------------------- Main Component -------------------- */
export default function ServiceManagement() {
  const token = localStorage.getItem("authToken") || "";
  const decoded = token ? parseJwt(token) : null;
  const branchId = decoded?.branchId;
  const storeId = decoded?.storeId;

  const queryClient = useQueryClient();

  if (!branchId) return <div className="p-6">Invalid session</div>;

  const { data: currency } = useCurrency(branchId, token);

  // UI state
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [centerModalOpen, setCenterModalOpen] = useState(false);

  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showEditItemModal, setShowEditItemModal] = useState(false);

  const [editingItem, setEditingItem] = useState<Item | null>(null);

  // Add/Edit Item form
  const [itemForm, setItemForm] = useState({
    name: "",
    description: "",
    iconSource: null as { type: "default" | "upload"; value: string } | null,
  });
  const [uploading, setUploading] = useState(false);

  // Service modals & state
  const [showEditServiceModal, setShowEditServiceModal] = useState(false);
  const [serviceFormEdit, setServiceFormEdit] = useState<{
    name: string;
    price: string;
    variantId: number | null;
    iconSource: { type: "default" | "upload"; value: string } | null;
  }>({
    name: "",
    price: "",
    variantId: null,
    iconSource: null,
  });


  const [serviceFormMaster, setServiceFormMaster] = useState<ServiceFormMasterState>({
    masterId: "",
    useVariant: false,
    variantId: "",
  });

  const [selectedService, setSelectedService] = useState<ItemService | null>(null);
  const [showAddServiceModal, setShowAddServiceModal] = useState(false);

  const [serviceFormAdd, setServiceFormAdd] = useState<ServiceFormAddState>({
    price: "",
    iconSource: null,
  });

  /* ---------- queries ---------- */
  const { data: items = [], isPending: itemsLoading } = useQuery<Item[]>({
    queryKey: ["items", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const res = await api.get(`/services/branch/${branchId}/items`);
      return res.data || [];
    },
  });

  const { data: itemWithServices, refetch: refetchItem } = useQuery({
    queryKey: ["item", selectedItem?.id],
    enabled: !!selectedItem?.id,
    queryFn: async () => {
      const res = await api.get(`/services/items/${selectedItem!.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
  });

  const { data: masterList } = useQuery({
    queryKey: ["serviceMaster", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const res = await api.get<ServiceMaster[]>(`/admin/service-master/${branchId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
  });

  const { data: variantList = [] } = useQuery({
    queryKey: ["variantMaster", branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const res = await api.get(`/admin/variant-master/${branchId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
  });

  const services: ItemService[] = (itemWithServices && itemWithServices.services) || [];

  /* ---------- helper: upload file ---------- */
  async function uploadFile(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/upload", fd, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });
      return res.data?.url;
    } finally {
      setUploading(false);
    }
  }

  /* ---------- mutations ---------- */
  const createItem = useMutation({
    mutationFn: async () => {
      const payload = {
        storeId,
        branchId,
        name: itemForm.name.trim(),
        description: itemForm.description?.trim() || null,
        iconPath: itemForm.iconSource?.value || null,
      };

      const res = await api.post("/services/items", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["items", branchId] });
      setShowAddItemModal(false);
      setItemForm({ name: "", description: "", iconSource: null });
      toast.success("Item created Successfully");
    },

    onError: (err: any) => {
      toast.error(err.message || err.response?.data?.error || "Failed to create item");
    },

  });

    const updateItem = useMutation({
    mutationFn: async (itemId: number) => {
      const payload = {
        name: itemForm.name.trim(),
        description: itemForm.description?.trim() || null,
        iconPath: itemForm.iconSource?.value || null,
        isActive: true,
      };

      const res = await api.put(`/services/items/${itemId}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["items", branchId] });
      queryClient.invalidateQueries({ queryKey: ["item", editingItem?.id] });
      setShowEditItemModal(false);
      setEditingItem(null);
      setItemForm({ name: "", description: "", iconSource: null });
       toast.success("Item updated Successfully");
    },
    onError: (err: any) => {
      toast.error(err.message || err.response?.data?.error || "Failed to update item");
    },
  });


  const deleteItem = useMutation({
    mutationFn: async (id: number) =>
      api.delete(`/services/items/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["items", branchId] });
      setCenterModalOpen(false);
      setSelectedItem(null);
       toast.success("Item deleted Successfully");
    },
    onError: (err: any) => {
      toast.error(err.message || err.response?.data?.error || "Failed to delete item");
    },
  });

  const createService = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post("/services/item-services", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    onSuccess: () => {
      refetchItem();
      toast.success("Service created Successfully");
    },
    onError: (err: any) => {
      toast.error(err.message || err.response?.data?.error || "Failed to create service");
    },
  });

  const updateService = useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: any }) =>
      api.put(`/services/item-services/${id}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["item", selectedItem?.id] });
      setSelectedService(null);
      setShowEditServiceModal(false);
      refetchItem();
       toast.success("Service updated Successfully");
    },
    onError: (err: any) => {
      toast.error(err.message || err.response?.data?.error || "Failed to update service");
    },
  });

  const deleteService = useMutation({
    mutationFn: async (id: number) =>
      api.delete(`/services/item-services/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["item", selectedItem?.id] });
      refetchItem();
      toast.success("Service deleted Successfully");
    },
    onError: (err: any) => {
      toast.error(err.message || err.response?.data?.error || "Failed to delete service");
    },
  });

  /* ---------- UI handlers ---------- */
  function openItemModal(item: Item) {
    setSelectedItem(item);
    setCenterModalOpen(true);
  }

  function openEditItem(item: Item) {
    setEditingItem(item);
    setItemForm({
      name: item.name,
      description: item.description || "",
      iconSource: item.iconPath ? { type: "upload", value: item.iconPath } : null,
    });
    setShowEditItemModal(true);
  }

  async function handleCreateItemWithUpload(file?: File) {
    try {
      if (file) {
        const url = await uploadFile(file);
        if (url) setItemForm((s) => ({ ...s, iconSource: { type: "upload", value: url } }));
      }

      if (!itemForm.name || itemForm.name.trim().length === 0) {
        return alert("Please enter an item name");
      }

      await createItem.mutateAsync();
    } catch (err: any) {
      console.error("upload/create item error", err);
      alert("Failed to upload/create item: " + (err?.message || err));
    }
  }

  async function handleUpdateItemWithUpload(itemId: number, file?: File) {
    try {
      if (file) {
        const url = await uploadFile(file);
        if (url) setItemForm((s) => ({ ...s, iconSource: { type: "upload", value: url } }));
      }
      updateItem.mutate(itemId);
    } catch (err) {
      console.error("upload/update item error", err);
      alert("Failed to upload/update item");
    }
  }

  function openServiceEditPopup(svc: ItemService) {
    setSelectedService(svc);

    setServiceFormEdit({
      name: svc.name,
      price: svc.price.toString(),
      variantId: svc.variantId ?? null,  
      iconSource: svc.iconPath ? { type: "upload", value: svc.iconPath } : null,
    });

    setShowEditServiceModal(true);
  }



  const handleDeleteService = (id: number) => {
    if (confirm("Are you sure you want to delete this service?")) {
      deleteService.mutate(id);
    }
  };

  useEffect(() => {
    if (!centerModalOpen) {
      setServiceFormAdd({ price: "", iconSource: null });
      setSelectedService(null);
      setEditingItem(null);
      setSelectedItem(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerModalOpen]);

  /* ---------- render ---------- */
  return (
    <div className="p-6">
      {/* header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Service Management</h1>

        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => {
              setItemForm({ name: "", description: "", iconSource: null });
              setShowAddItemModal(true);
            }}
          >
            <Plus className="mr-2" />
            Add Item
          </Button>
        </div>
      </div>

      {/* grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-8 gap-6">
        {itemsLoading ? (
          <div>Loading items...</div>
        ) : items.length === 0 ? (
          <div className="text-muted-foreground">No items found.</div>
        ) : (
          items.map((item) => (
            <Card
              key={item.id}
              className="relative p-4 flex flex-col justify-between cursor-pointer transition-all duration-200 rounded-xl border border-gray-200 hover:shadow-lg hover:bg-gray-50 hover:border-gray-300"
              onClick={() => openItemModal(item)}
            >
              {/* 3-dots menu */}
              <div
                className="absolute top-3 right-1 z-20"
                onClick={(e) => e.stopPropagation()} // Prevent card click
                onMouseDown={(e) => e.stopPropagation()} // Prevent card focus / press
                onPointerDown={(e) => e.stopPropagation()} // Prevent triggering parent listeners
              >
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" className="p-1 rounded hover:bg-gray-100" onClick={(e) => e.stopPropagation()}>
                      <MoreVertical size={14} />
                    </button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent align="end" sideOffset={4} className="rounded-md shadow-md" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditItem(item);
                      }}
                    >
                      <Pencil size={14} className="mr-2" /> Edit Item
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      className="text-red-600"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!confirm("Delete item and its services?")) return;
                        deleteItem.mutate(item.id);
                      }}
                    >
                      <Trash2 size={14} className="mr-2" /> Delete Item
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Main content */}
              <div>
                <div className="flex items-center gap-3">
                  {item.iconPath ? (
                    <img src={resolveIconPath(item.iconPath) || ""} alt={item.name} className="w-14 h-14 object-contain rounded" />
                  ) : (
                    <div className="w-14 h-14 grid place-items-center bg-gray-100 rounded">
                      <ImageIcon className="w-6 h-6 text-gray-400" />
                    </div>
                  )}

                  <div />
                </div>

                <div className="font-semibold text-lg">{capitalize(item.name)}</div>
                <div className="text-xs text-gray-500">#{item.itemId}</div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Center modal: selected item + services */}
      {centerModalOpen && selectedItem && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white max-w-3xl w-full rounded-2xl shadow-2xl overflow-hidden transform transition-all duration-200">
            <div className="p-5 grid gap-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  {/* ITEM ICON */}
                  {selectedItem.iconPath ? (
                    <img src={resolveIconPath(selectedItem.iconPath) || ""} alt={selectedItem.name} className="w-14 h-14 object-contain rounded" />
                  ) : (
                    <div className="w-14 h-14 grid place-items-center bg-gray-100 rounded">
                      <ImageIcon className="w-6 h-6 text-gray-400" />
                    </div>
                  )}

                  {/* ITEM NAME + ID */}
                  <div>
                    <h3 className="text-xl font-semibold">{selectedItem.name}</h3>
                    <p className="text-xs text-gray-500">#{selectedItem.itemId}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button size="sm" className="mr-2" onClick={() => setShowAddServiceModal(true)}>
                    Add Service
                  </Button>

                  <Button variant="secondary" size="sm" onClick={() => setCenterModalOpen(false)}>
                    Close
                  </Button>
                </div>
              </div>

              {/* Services */}
              {services.length === 0 ? (
                <p className="text-sm text-gray-500">No services yet.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {services.map((svc) => (
                    <ServiceCard key={svc.id} svc={svc} currencySymbol={currency?.currencySymbol} onEdit={openServiceEditPopup} onDelete={handleDeleteService} />
                  ))}
                </div>
              )}

              {/* Add / Edit Service area (modals handled below) */}
            </div>
          </div>
        </div>
      )}

      {/* ADD SERVICE POPUP */}
      {showAddServiceModal && selectedItem && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white w-full max-w-xl rounded-xl shadow-xl p-6">
            <h3 className="text-lg font-semibold mb-4">Add Service</h3>

            <div className="grid gap-4">
              {/* SERVICE MASTER DROPDOWN */}
              <div>
                <label className="text-sm font-medium">Select Service</label>
                <select
                  value={serviceFormMaster.masterId}
                  onChange={(e) => {
                    const selectedId = e.target.value;
                    setServiceFormMaster((s) => ({ ...s, masterId: selectedId }));

                    const master = masterList?.find((m) => String(m.id) === selectedId);
                    if (master) {
                      // ensure iconSource.value is always string
                      setServiceFormAdd((prev) => ({
                        ...prev,
                        iconSource: { type: "upload", value: master.iconPath || "" },
                      }));
                    }
                  }}
                  className="border p-2 rounded-md w-full"
                >
                  <option value="">-- Select Service --</option>
                  {masterList?.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* ENABLE VARIANT */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={serviceFormMaster.useVariant || false}
                  onChange={(e) => setServiceFormMaster((s) => ({ ...s, useVariant: e.target.checked }))}
                />
                <span className="text-sm font-medium">Enable Variant</span>
              </div>

              {/* VARIANT DROPDOWN */}
              {serviceFormMaster.useVariant && (
                <div>
                  <label className="text-sm font-medium">Select Variant</label>
                  <select
                    value={serviceFormMaster.variantId || ""}
                    onChange={(e) => setServiceFormMaster((s) => ({ ...s, variantId: e.target.value }))}
                    className="border p-2 rounded-md w-full"
                  >
                    <option value="">-- Select Variant --</option>
                    {variantList.map((v: VariantMaster) => (
                      <option key={v.id} value={String(v.id)}>
                        {capitalize(v.name)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* PRICE */}
              <div>
                <label className="text-sm font-medium">Price</label>
                <Input placeholder="Enter price" type="number" value={serviceFormAdd.price} onChange={(e) => setServiceFormAdd((s) => ({ ...s, price: e.target.value }))} />
              </div>

              {/* BUTTONS */}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowAddServiceModal(false)}>
                  Cancel
                </Button>

                <Button
                  onClick={() => {
                    if (!selectedItem) return;
                    if (!serviceFormMaster.masterId) return alert("Select a service");

                    createService.mutate({
                      storeId,
                      branchId,
                      itemId: selectedItem.id,
                      serviceMasterId: Number(serviceFormMaster.masterId),
                      variantId: serviceFormMaster.useVariant ? Number(serviceFormMaster.variantId) : null,
                      price: Number(serviceFormAdd.price),
                      iconPath: serviceFormAdd.iconSource?.value || null,
                    });

                    setServiceFormAdd({ price: "", iconSource: null });
                    setServiceFormMaster({ masterId: "", useVariant: false, variantId: "" });
                    setShowAddServiceModal(false);
                  }}
                >
                  Add Service
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Add Item Modal ---------- */}
      {showAddItemModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl shadow-xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Add Item</h3>
            </div>

            <div className="grid gap-3">
              <Input placeholder="Name" value={itemForm.name} onChange={(e) => setItemForm((s) => ({ ...s, name: e.target.value }))} />
              <Textarea placeholder="Description" value={itemForm.description} onChange={(e) => setItemForm((s) => ({ ...s, description: e.target.value }))} />

              <div>
                <h4 className="mb-2">Icon</h4>
                <IconPicker
                  mode="item"
                  selected={itemForm.iconSource}
                  onSelectDefault={(key) => setItemForm((s) => ({ ...s, iconSource: { type: "default", value: key || "" } }))}
                  onUpload={async (file: File) => {
                    const url = await uploadFile(file);
                    if (url) setItemForm((s) => ({ ...s, iconSource: { type: "upload", value: url } }));
                  }}
                />
                <div className="text-sm mt-2">{uploading ? "Uploading..." : itemForm.iconSource ? (itemForm.iconSource.type === "upload" ? "Uploaded icon selected" : `Selected icon: ${itemForm.iconSource.value}`) : "No icon selected"}</div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowAddItemModal(false)}>
                  Cancel
                </Button>
                <Button onClick={() => handleCreateItemWithUpload()} disabled={!itemForm.name || createItem.isPending || uploading}>
                  {createItem.isPending ? "Creating..." : "Create Item"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Edit Item Modal ---------- */}
      {showEditItemModal && editingItem && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl shadow-xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Edit Item</h3>
              <Button variant="secondary" onClick={() => { setShowEditItemModal(false); setEditingItem(null); }}>
                Close
              </Button>
            </div>

            <div className="grid gap-3">
              <Input placeholder="Name" value={itemForm.name} onChange={(e) => setItemForm((s) => ({ ...s, name: e.target.value }))} />
              <Textarea placeholder="Description" value={itemForm.description} onChange={(e) => setItemForm((s) => ({ ...s, description: e.target.value }))} />

              <div>
                <h4 className="mb-2">Icon</h4>
                <IconPicker
                  mode="item"
                  selected={itemForm.iconSource}
                  onSelectDefault={(key) => setItemForm((s) => ({ ...s, iconSource: { type: "default", value: key || "" } }))}
                  onUpload={async (file: File) => {
                    const url = await uploadFile(file);
                    if (url) setItemForm((s) => ({ ...s, iconSource: { type: "upload", value: url } }));
                  }}
                />
                <div className="text-sm mt-2">{uploading ? "Uploading..." : itemForm.iconSource ? (itemForm.iconSource.type === "upload" ? "Uploaded icon selected" : `Default: ${itemForm.iconSource.value}`) : "No icon selected"}</div>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => { setShowEditItemModal(false); setEditingItem(null); }}>
                  Cancel
                </Button>
                <Button onClick={() => handleUpdateItemWithUpload(editingItem.id)} disabled={!itemForm.name || updateItem.isPending || uploading}>
                  {updateItem.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Service Modal */}
      {showEditServiceModal && selectedService && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white w-full max-w-xl rounded-xl shadow-xl p-6">
            <h3 className="text-lg font-semibold mb-4">Edit Service</h3>

            <div className="grid gap-4">
              {/* READONLY SERVICE NAME */}
              <div>
                <label className="text-sm font-medium">Service Name</label>
                <Input value={serviceFormEdit.name} readOnly />
              </div>

              {/* VARIANT DROPDOWN */}
              <div>
                <label className="text-sm font-medium">Variant</label>
                  <select
                    value={
                      serviceFormEdit.variantId === null
                        ? ""
                        : serviceFormEdit.variantId
                    }
                    onChange={(e) =>
                      setServiceFormEdit((s) => ({
                        ...s,
                        variantId: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="border p-2 rounded-md w-full"
                  >
                    <option value="">-- No Variant --</option>

                    {variantList.map((v: VariantMaster) => (
                      <option key={v.id} value={v.id}>
                        {capitalize(v.name)}
                      </option>
                    ))}
                  </select>
              </div>

              {/* PRICE FIELD */}
              <div>
                <label className="text-sm font-medium">Price</label>
                <Input
                  placeholder="Enter price"
                  type="number"
                  value={serviceFormEdit.price}
                  onChange={(e) =>
                    setServiceFormEdit((s) => ({
                      ...s,
                      price: e.target.value,
                    }))
                  }
                />
              </div>

              {/* BUTTONS */}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowEditServiceModal(false)}>
                  Cancel
                </Button>

                <Button
                  onClick={() => {
                    updateService.mutate({
                      id: selectedService.id,
                      payload: {
                        price: Number(serviceFormEdit.price),
                        variantId: serviceFormEdit.variantId || null,
                      },
                    });
                    setSelectedService(null);
                    setShowEditServiceModal(false);
                    refetchItem();
                  }}
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
