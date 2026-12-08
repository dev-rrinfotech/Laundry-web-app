import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../../api";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Separator } from "../../components/ui/separator";
import { Badge } from "../../components/ui/badge";
import toast from "react-hot-toast";

/* ------------------------------------------------------------------ */
/* TYPES */
/* ------------------------------------------------------------------ */

type ComplaintItem = {
  orderItemId: number;
  itemName: string;
  serviceName: string;
  deliveredQty: number;
  affectedQty: number;
};

type ComplaintScope = "ORDER" | "ITEM";

/* ------------------------------------------------------------------ */
/* COMPONENT */
/* ------------------------------------------------------------------ */

export default function OrderComplaintCreate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";

  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [scope, setScope] = useState<ComplaintScope>("ITEM");
  const [complaintType, setComplaintType] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [description, setDescription] = useState("");

  const [items, setItems] = useState<ComplaintItem[]>([]);

  /* ------------------------------------------------------------------ */
  /* FETCH ORDER */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    api.get(`/admin/orders/${id}`).then((res) => {
      const o = res.data;

      if (o.status !== "delivered") {
        toast.error("Complaint allowed only after delivery");
        navigate(-1);
        return;
      }

      setOrder(o);

      setItems(
        (o.items || [])
          .filter((i: any) => i.status === "active")
          .map((i: any) => ({
            orderItemId: Number(i.id),
            itemName: i.itemService?.item?.name || "-",
            serviceName:
              i.itemService?.name ||
              i.itemService?.serviceMaster?.name ||
              "-",
            deliveredQty: i.qty,
            affectedQty: 0,
          }))
      );

      setLoading(false);
    });
  }, [id]);

  /* ------------------------------------------------------------------ */
  /* SUBMIT */
  /* ------------------------------------------------------------------ */

  const submitComplaint = async () => {
    if (!complaintType) {
      toast.error("Select complaint type");
      return;
    }

    if (!description.trim()) {
      toast.error("Description is required");
      return;
    }

    if (
      scope === "ITEM" &&
      !items.some((i) => i.affectedQty > 0)
    ) {
      toast.error("Select at least one affected item");
      return;
    }

    if (
      !confirm(
        "Confirm complaint submission?\nThis action cannot be undone."
      )
    )
      return;

    await api.post("/admin/complaints/create", {
      orderId: order.id,
      scope,
      type: complaintType,
      priority,
      description,
      items:
        scope === "ITEM"
          ? items
              .filter((i) => i.affectedQty > 0)
              .map((i) => ({
                orderItemId: i.orderItemId,
                affectedQty: i.affectedQty,
              }))
          : [],
    });

    toast.success("Complaint created successfully");
    handleOrderView(order.id);
  };


  const handleOrderView = (orderId: number) => {
  if (!decoded?.role) return;

  if (["admin", "superadmin"].includes(decoded.role)) {
    navigate(`/admin/orders/${orderId}`);
    return;
  }

  if (decoded.role === "staff") {
    navigate(`/staff/orders/${orderId}`);
    return;
  }

  navigate("/");
};


  /* ------------------------------------------------------------------ */
  /* RENDER */
  /* ------------------------------------------------------------------ */

  if (loading) return <p className="p-6">Loading...</p>;
  if (!order) return null;

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold">
          Create Complaint – #{order.orderCode}
        </h1>
        <Badge>Delivered</Badge>
      </div>

      {/* SCOPE */}
      <Card className="p-5">
        <h2 className="font-semibold mb-3">Complaint Scope</h2>
        <div className="flex gap-6">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={scope === "ITEM"}
              onChange={() => setScope("ITEM")}
            />
            Item Level
          </label>

          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={scope === "ORDER"}
              onChange={() => setScope("ORDER")}
            />
            Order Level
          </label>
        </div>
      </Card>

      {/* ITEMS */}
      {scope === "ITEM" && (
        <Card className="p-5">
          <h2 className="font-semibold mb-3">Affected Items</h2>

          <table className="w-full text-sm border">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-2 text-left">Item</th>
                <th className="p-2 text-left">Service</th>
                <th className="p-2 text-center">Delivered</th>
                <th className="p-2 text-center">Affected</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => (
                <tr key={it.orderItemId} className="border-t">
                  <td className="p-2">{it.itemName}</td>
                  <td className="p-2">{it.serviceName}</td>
                  <td className="p-2 text-center">
                    {it.deliveredQty}
                  </td>
                  <td className="p-2 text-center">
                    <Input
                      type="number"
                      min={0}
                      max={it.deliveredQty}
                      value={it.affectedQty}
                      className="w-20 text-center"
                      onChange={(e) => {
                        const v = Math.min(
                          it.deliveredQty,
                          Number(e.target.value)
                        );
                        const copy = [...items];
                        copy[idx].affectedQty = isNaN(v) ? 0 : v;
                        setItems(copy);
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* DETAILS */}
      <Card className="p-5 space-y-4">
        <h2 className="font-semibold">Complaint Details</h2>

        <div>
          <label className="block text-sm mb-1">Type</label>
          <select
            className="border rounded p-2 w-full"
            value={complaintType}
            onChange={(e) => setComplaintType(e.target.value)}
          >
            <option value="">Select type</option>
            <option value="DAMAGED">Damaged</option>
            <option value="STAIN">Stain not removed</option>
            <option value="SHRINK">Shrinkage</option>
            <option value="COLOR_BLEED">Color bleed</option>
            <option value="MISSING">Missing item</option>
            <option value="LATE_DELIVERY">Late delivery</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-sm mb-1">Priority</label>
          <select
            className="border rounded p-2 w-full"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
        </div>

        <div>
          <label className="block text-sm mb-1">
            Description <span className="text-red-500">*</span>
          </label>
          <Textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue clearly"
          />
        </div>
      </Card>

      <Separator />

      {/* ACTIONS */}
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={() => navigate(-1)}>
          Cancel
        </Button>
        <Button variant="destructive" onClick={submitComplaint}>
          Submit Complaint
        </Button>
      </div>
    </div>
  );
}
