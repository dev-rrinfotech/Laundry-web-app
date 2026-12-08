import React, { useEffect, useState, useMemo, useCallback } from "react";
import { api } from "../../api";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import { Card } from "../../components/ui/card";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Input } from "../../components/ui/input";
import { useNavigate } from "react-router-dom";
import type { UseMutationResult } from "@tanstack/react-query";

// Icons
import {
  Clock,
  Cog,
  Truck,
  CheckCircle,
  XCircle,
  type LucideIcon,
} from "lucide-react";

// -------------------------------
// TYPES
// -------------------------------
export type OrderStatus =
  | "pending"
  | "in_process"
  | "ready_for_delivery"
  | "delivered"
  | "cancelled";

export interface Order {
  id: number;
  orderCode: string;
  customer?: { name?: string };
  createdAt: string;
  status: OrderStatus;
  deliveryTime: string;
  cancellationDate: string;
}


// -------------------------------
// CONSTANTS
// -------------------------------
const STATUS_COLUMNS: Record<OrderStatus, string> = {
  pending: "Pending",
  in_process: "Processing",
  ready_for_delivery: "Ready for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_ICONS: Record<OrderStatus, LucideIcon> = {
  pending: Clock,
  in_process: Cog,
  ready_for_delivery: Truck,
  delivered: CheckCircle,
  cancelled: XCircle,
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 border-yellow-400",
  in_process: "bg-blue-100 border-blue-400",
  ready_for_delivery: "bg-purple-100 border-purple-400",
  delivered: "bg-green-100 border-green-400",
  cancelled: "bg-red-100 border-red-400",
};

const isToday = (date?: string | Date | null) => {
  if (!date) return false;

  const d = new Date(date);
  const now = new Date();

  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  );
};




// -------------------------------
// ORDER CARD
// -------------------------------
const OrderCard = React.memo(function OrderCard({
  order,
  navigate,
  updateStatus,
}: {
  order: Order;
  navigate: (path: string) => void;
  updateStatus: UseMutationResult<any, Error, { id: number; status: OrderStatus }>;
}) {
  function handleClick(e: React.MouseEvent) {
    if ((e as any).detail === 0) return;
    navigate(`/admin/orders/${order.id}`);
  }

  const status = order.status;

  return (
    <Card
      className={`p-4 mb-4 shadow border-l-4 rounded-xl transition-all cursor-pointer ${STATUS_COLORS[status]}`}
      onClick={handleClick}
    >
      <div className="flex flex-col gap-2 w-full overflow-hidden">
        <p className="font-semibold text-sm truncate">#{order.orderCode}</p>

        <p className="text-sm text-gray-700 truncate">
          {order.customer?.name || "-"}
        </p>

        <p className="text-xs text-gray-500">
          {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "-"}
        </p>

        <div className="mt-1" />

        <div className="w-full">
          <p className="text-xs text-gray-600 mb-1">Status:</p>

          {status === "delivered" || status === "cancelled" ? (
            <div className="text-center">
              <span className="inline-block px-2 py-1 rounded text-xs bg-white/60">
                {STATUS_COLUMNS[status]}
              </span>
            </div>
          ) : (
            <select
              className="border p-1 rounded text-sm w-full"
              disabled={updateStatus.isPending}
              value={status}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) =>
                updateStatus.mutate({
                  id: Number(order.id),
                  status: e.target.value as OrderStatus,
                })
              }
            >
              <option value="pending">Pending</option>
              <option value="in_process">Processing</option>
              <option value="ready_for_delivery">Ready for Delivery</option>
            </select>
          )}
        </div>
      </div>
    </Card>
  );
});

// -------------------------------
// MAIN BOARD
// -------------------------------
export default function OrderStatusBoard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";
  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const branchId = decoded?.branchId ?? null;

  // -------------------------------
  // FETCH ORDERS
  // -------------------------------
  useEffect(() => {
    api.get(`/admin/orders?branchId=${branchId}`).then((res) => {
      const normalized: Order[] = res.data.map((o: any) => ({
        ...o,
        id: Number(typeof o.id === "object" ? o.id.value : o.id),
      }));
      setOrders(normalized);
    });
  }, [branchId]);

  // -------------------------------
  // UPDATE STATUS
  // -------------------------------
  const updateStatus = useMutation<any, Error, { id: number; status: OrderStatus }>({
    mutationFn: async ({ id, status }) =>
      api.patch(`/admin/orders/${id}/status`, { status }),
    onSuccess: () => {
      toast.success("Order status updated");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });

  // -------------------------------
  // FILTER ORDERS
  // -------------------------------
  const filteredOrders = useMemo(() => {
    const s = search.toLowerCase();
    return orders.filter(
      (o) =>
        o.orderCode.toLowerCase().includes(s) ||
        o.customer?.name?.toLowerCase().includes(s)
    );
  }, [orders, search]);

  // -------------------------------
  // GROUP BY STATUS
  // -------------------------------
  const grouped = useMemo(
    () =>
      (Object.keys(STATUS_COLUMNS) as OrderStatus[]).reduce(
        (acc, status) => {
          acc[status] = filteredOrders.filter((o) => {
            if (o.status !== status) return false;

            //  Delivered → group by deliveryTime
            if (status === "delivered") {
              return isToday(o.deliveryTime);
            }

            //  Cancelled → group by cancellationDate
            if (status === "cancelled") {
              return isToday(o.cancellationDate);
            }

            //  Other statuses → no date filter
            return true;
          });

          return acc;
        },
        {} as Record<OrderStatus, Order[]>
      ),
    [filteredOrders]
  );




  // -------------------------------
  // DRAG END
  // -------------------------------
  const onDragEnd = useCallback(
    (result: DropResult) => {
      if (!result.destination) return;

      const from = result.source.droppableId as OrderStatus;
      const to = result.destination.droppableId as OrderStatus;
      if (from === to) return;

      const orderId = Number(result.draggableId);
      const dragged = orders.find((o) => o.id === orderId);
      if (!dragged) return;

      if (["delivered", "cancelled"].includes(dragged.status)) {
        toast.error("This order cannot be moved.");
        return;
      }
      if (["delivered", "cancelled"].includes(to)) {
        toast.error("Cannot move into Delivered or Cancelled.");
        return;
      }

      // optimistic update
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: to } : o))
      );

      updateStatus.mutate(
        { id: orderId, status: to },
        {
          onError: () => {
            toast.error("Failed to update status");
            // rollback
            setOrders((prev) =>
              prev.map((o) =>
                o.id === orderId ? { ...o, status: dragged.status } : o
              )
            );
          },
        }
      );
    },
    [orders, updateStatus]
  );

  // -------------------------------
  // RENDER
  // -------------------------------
  return (
    <div className="col-span-8 flex flex-col gap-3 overflow-hidden">

    <h1 className="text-xl font-semibold">Order Status Board</h1>
    <div className="p-6 w-full space-y-6">
      <Input
        placeholder="Search by Order ID or Customer Name"
        className="max-w-md"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid grid-cols-5 gap-4 mt-6">
          {(Object.keys(STATUS_COLUMNS) as OrderStatus[]).map((status) => {
            const Icon = STATUS_ICONS[status];

            return (
              <Droppable droppableId={status} key={status}>
                {(provided) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className="bg-gray-100 rounded-xl p-4 border shadow-sm min-h-[650px]"
                  >
                  <h2 className="flex items-center justify-between mb-4 font-semibold">
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />

                      <span className="truncate">
                        {STATUS_COLUMNS[status]}
                      </span>

                      {(status === "delivered" || status === "cancelled") && (
                        <span className="shrink-0 ml-1 px-1.5 py-0.5 text-[10px] rounded bg-gray-200 text-gray-600 whitespace-nowrap">
                          Today
                        </span>
                      )}
                    </span>

                    <span className="shrink-0 bg-white px-2 py-1 rounded text-xs shadow">
                      {grouped[status].length}
                    </span>
                  </h2>
                    {grouped[status].map((order, index) => (
                      <Draggable
                        key={order.id}
                        draggableId={String(order.id)}
                        index={index}
                        isDragDisabled={["delivered", "cancelled"].includes(order.status)}
                      >
                        {(provided) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className="mb-3"
                          >
                            <OrderCard
                              order={order}
                              navigate={navigate}
                              updateStatus={updateStatus}
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}

                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            );
          })}
        </div>
      </DragDropContext>
      </div>
    </div>
    
  );
}
