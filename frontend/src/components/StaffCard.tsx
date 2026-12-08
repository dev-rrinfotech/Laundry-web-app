// src/components/StaffCard.tsx
import type { User } from "../auth/token";

type Props = {
  staff: User;
  onEdit: (staff: User) => void;
  onDelete: (staffId: number) => void;
};

export default function StaffCard({ staff, onEdit, onDelete }: Props) {
  const roleColors: Record<string, string> = {
    staff: "bg-green-100 text-green-800",
    driver: "bg-blue-100 text-blue-800",
    admin: "bg-yellow-100 text-yellow-800",
  };

  const roleClass = roleColors[staff.role] || "bg-gray-100 text-gray-800";

  return (
    <div className="bg-white dark:bg-slate-800 border rounded-2xl p-4 shadow-sm hover:shadow-md transition hover:scale-[1.02]">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-indigo-700 font-semibold">
          {staff.name ? staff.name[0].toUpperCase() : staff.username[0].toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {staff.name || staff.username}
            </h3>
            <span className={`text-xs px-2 py-1 rounded-full ${roleClass}`}>
              {staff.role}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-300 truncate">
            {staff.email ?? "—"} · {staff.phone ?? "—"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Employee ID: <span className="font-medium">{staff.staffProfile?.employeeId ?? "N/A"}</span>
          </p>
          <p className="text-xs text-slate-400">
            Shift: <span className="font-medium">{staff.staffProfile?.shift ?? "N/A"}</span>
          </p>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <button
          onClick={() => onEdit(staff)}
          className="px-3 py-1 rounded-md border hover:bg-slate-50 dark:hover:bg-slate-700 text-sm"
        >
          Edit
        </button>
        <button
          onClick={() => onDelete(staff.id)}
          className="px-3 py-1 rounded-md border text-red-600 hover:bg-red-50 dark:hover:bg-red-700 text-sm"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
