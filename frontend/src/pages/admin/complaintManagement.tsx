import React, { useEffect, useState, useMemo, useCallback } from "react";
import { api } from "../../api";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { useMutation, type UseMutationResult } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import {
  AlertCircle,
  Cog,
  CheckCircle,
  type LucideIcon,
} from "lucide-react";

/* ---------------------------------
   TYPES
--------------------------------- */
export type ComplaintStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";

export interface Complaint {
  id: number;
  complaintCode: string;
  status: ComplaintStatus;
  description: string;
  createdAt: string;
  order?: { id: number; orderCode: string };
  customer?: { name: string };
}

/* ---------------------------------
   CONSTANTS
--------------------------------- */
const COLUMNS: Record<ComplaintStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
};

const ICONS: Record<ComplaintStatus, LucideIcon> = {
  OPEN: AlertCircle,
  IN_PROGRESS: Cog,
  RESOLVED: CheckCircle,
};

const COLORS: Record<ComplaintStatus, string> = {
  OPEN: "bg-red-100 border-red-400",
  IN_PROGRESS: "bg-blue-100 border-blue-400",
  RESOLVED: "bg-green-100 border-green-400",
};

/* ---------------------------------
   CARD
--------------------------------- */
const ComplaintCard = React.memo(function ComplaintCard({
  complaint,
  navigate,
  updateStatus,
}: {
  complaint: Complaint;
  navigate: (path: string) => void;
  updateStatus: UseMutationResult<
    any,
    Error,
    { id: number; status: ComplaintStatus }
  >;
}) {
  function handleClick(e: React.MouseEvent) {
    if ((e as any).detail === 0) return;
    if (complaint.order?.id) {
      navigate(`/admin/orders/${complaint.order.id}`);
    }
  }

  return (
    <Card
      className={`p-4 mb-4 shadow border-l-4 rounded-xl cursor-pointer ${COLORS[complaint.status]}`}
      onClick={handleClick}
    >
      <p className="font-semibold text-sm">{complaint.complaintCode}</p>

      <p className="text-xs text-gray-600">
        Order: {complaint.order?.orderCode || "-"}
      </p>

      <p className="text-xs text-gray-500">{complaint.customer?.name || "Guest"}</p>

      {(complaint.status === "OPEN" || complaint.status === "IN_PROGRESS") && (
        <select
          className="border p-1 rounded text-sm w-full mt-2"
          disabled={updateStatus.isPending}
          value={complaint.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) =>
            updateStatus.mutate({
              id: complaint.id,
              status: e.target.value as ComplaintStatus,
            })
          }
        >
          <option value={complaint.status} disabled>
            {COLUMNS[complaint.status]}
          </option>

          {complaint.status === "OPEN" && (
            <option value="IN_PROGRESS">In Progress</option>
          )}

          {complaint.status === "IN_PROGRESS" && (
            <option value="RESOLVED">Resolve</option>
          )}
        </select>
      )}
    </Card>
  );
});

/* ---------------------------------
   MAIN BOARD
--------------------------------- */
export default function ComplaintStatusBoard() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  /* AUTH */
  const token = localStorage.getItem("authToken") || "";
  const decoded = token ? JSON.parse(atob(token.split(".")[1])) : null;
  const branchId = decoded?.branchId;

  /* FETCH */
  useEffect(() => {
    if (!branchId) return;
    api
      .get(`/admin/complaints?branchId=${branchId}&limit=200`)
      .then((res) => setComplaints(res.data.data))
      .catch(() => toast.error("Failed to load complaints"));
  }, [branchId]);

  /* UPDATE STATUS */
  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ComplaintStatus }) =>
      api.patch(`/admin/complaints/${id}/status`, {
        status,
        actionTaken: status === "RESOLVED" ? "Resolved by staff" : undefined,
      }),

    onSuccess: (_res) => {
      toast.success("Complaint updated");
    },

    onError: (err: any) => {
      toast.error(err?.response?.data?.error || "Update failed");
    },
  });

  /* FILTER */
  const filtered = useMemo(() => {
    const s = search.toLowerCase();
    return complaints.filter(
      (c) =>
        c.complaintCode.toLowerCase().includes(s) ||
        c.customer?.name?.toLowerCase().includes(s)
    );
  }, [complaints, search]);

  /* GROUP */
  const grouped = useMemo(
    () =>
      (Object.keys(COLUMNS) as ComplaintStatus[]).reduce(
        (acc, status) => {
          acc[status] = filtered.filter((c) => c.status === status);
          return acc;
        },
        {} as Record<ComplaintStatus, Complaint[]>
      ),
    [filtered]
  );

  /* DRAG END */
  const onDragEnd = useCallback(
  (result: DropResult) => {
    if (!result.destination) return;
    
    
    const to = result.destination.droppableId as ComplaintStatus;
    const complaintId = Number(result.draggableId);

    setComplaints((prev) => {
      const existing = prev.find((c) => c.id === complaintId);
      if (!existing) return prev;

      const from = existing.status;

      //  final state
      if (from === "RESOLVED") {
        toast.error("This complaint cannot be moved.");
        return prev;
      }

      //  workflow validation (THIS WAS MISSING)
      const workflow: Record<ComplaintStatus, ComplaintStatus[]> = {
        OPEN: ["IN_PROGRESS"],
        IN_PROGRESS: ["RESOLVED"],
        RESOLVED: [],
      };

      if (!workflow[from].includes(to)) {
        toast.error(`Invalid transition: ${from} → ${to}`);
        return prev;
      }

      //  optimistic update
      const next = prev.map((c) =>
        c.id === complaintId ? { ...c, status: to } : c
      );

      updateStatus.mutate(
        { id: complaintId, status: to },
        {
          onError: () => {
            toast.error("Failed to update complaint status");
            setComplaints((curr) =>
              curr.map((c) =>
                c.id === complaintId ? { ...c, status: from } : c
              )
            );
          },
        }
      );

      return next;
    });
  },
  [updateStatus]
);

  /* RENDER */
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Complaints Board</h1>

      <Input
        placeholder="Search complaints"
        className="max-w-md"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid grid-cols-3 gap-4 mt-4">
          {(Object.keys(COLUMNS) as ComplaintStatus[]).map((status) => {
            const Icon = ICONS[status];

            return (
              <Droppable droppableId={status} key={status}>
                {(provided) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className="bg-gray-100 rounded-xl p-4 border shadow-sm min-h-[600px]"
                  >
                    <h2 className="flex items-center justify-between mb-4 font-semibold">
                      <span className="flex items-center gap-2">
                        <Icon className="w-4 h-4" />
                        {COLUMNS[status]}
                      </span>
                      <span className="bg-white px-2 py-1 rounded text-xs shadow">
                        {grouped[status].length}
                      </span>
                    </h2>

                    {grouped[status].map((c, index) => (
                      <Draggable
                        key={c.id}
                        draggableId={String(c.id)}
                        index={index}
                        isDragDisabled={c.status === "RESOLVED"}
                      >
                        {(provided) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className="mb-3"
                          >
                            <ComplaintCard
                              complaint={c}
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
  );
}
