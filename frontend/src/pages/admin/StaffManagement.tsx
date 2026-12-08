import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api";
import { parseJwt } from "../../auth/token";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import Modal from "../../components/Modal";
import { AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../../components/ui/dropdown-menu";




interface Staff {
  id: number;
  name: string;
  username: string;
  email: string;
  phone: string;
  role: string;
  staffProfile?: {
    employeeId?: string;
    shift?: string;
  } | null;
  driverProfile?: {
    employeeId?: string;
    shift?: string;
  } | null;
  adminProfile?: {
    employeeId?: string;
  } | null;
}

function formatName(name: string) {
  return name
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}



export default function StaffManagement() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const token = localStorage.getItem("authToken");
  const decoded = token ? parseJwt(token) : null;
  const branchId = decoded?.branchId;

  const [editing, setEditing] = useState<Staff | null>(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);


  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterShift, setFilterShift] = useState("all");
  const [filterEmpId, _setFilterEmpId] = useState("all");

  

  const [editForm, setEditForm] = useState({
    id: 0,
    name: "",
    email: "",
    phone: "",
    role: "staff",
    employeeId: "",
    shift: "",
    newPassword: "",
    confirmPassword: "",
  });

  const shifts = ["Morning", "Afternoon", "Evening", "Night"];

  const { data: staffList = [], isLoading } = useQuery({
    queryKey: ["staff", branchId],
    queryFn: async () => {
      const res = await api.get(`/admin/staffManagement/${branchId}`);
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) =>
      await api.delete(`/admin/staffManagement/${branchId}/${id}`),

    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff", branchId] });
      toast.success("Staff deleted");
    },
  });


  const updateMutation = useMutation({
    mutationFn: async (data: typeof editForm) => {
      const payload = {
        user: {
          name: data.name,
          email: data.email || null,
          phone: data.phone || null,
          role: data.role,
        },
        staffProfile: {
          employeeId: data.employeeId || null,
          shift: data.shift || null,
        },
      };

      return api.put(
        `/admin/staffManagement/${branchId}/${data.id}`,
        payload
      );
    },

    onSuccess: () => {
      toast.success("Staff updated");
      qc.invalidateQueries({ queryKey: ["staff", branchId] });
      setEditing(null);
    },
  });


  const handleChangePassword = async () => {
    if (!editForm.newPassword || !editForm.confirmPassword)
      return toast.error("Fill both password fields");

    if (editForm.newPassword !== editForm.confirmPassword)
      return toast.error("Passwords do not match");

    try {
      await api.put(`/admin/staffManagement/user/${editForm.id}/change-password`, {
        newPassword: editForm.newPassword,
      });
      toast.success("Password updated");
      setShowPasswordForm(false);
      setEditForm({ ...editForm, newPassword: "", confirmPassword: "" });
    } catch {
      toast.error("Failed to update password");
    }
  };

  const filteredStaff = staffList.filter((s: Staff) => {
    const empId =
      s.staffProfile?.employeeId ||
      s.driverProfile?.employeeId ||
      s.adminProfile?.employeeId ||
      "";

    const matchesSearch =
      (s.name?.toLowerCase().includes(search.toLowerCase()) ||
        s.username?.toLowerCase().includes(search.toLowerCase()) ||
        s.email?.toLowerCase().includes(search.toLowerCase()) ||
        s.phone?.toLowerCase().includes(search.toLowerCase()) ||
        empId.toLowerCase().includes(search.toLowerCase()));

    const matchesRole = filterRole === "all" || s.role === filterRole;

    const matchesShift =
      filterShift === "all" ||
      s.staffProfile?.shift === filterShift;

    const matchesEmpId =
      filterEmpId === "all" ||
      empId.toLowerCase() === filterEmpId.toLowerCase();

    return matchesSearch && matchesRole && matchesShift && matchesEmpId;
  });

  


  if (isLoading) return <p className="p-6">Loading staff...</p>;

  return (
    <div className="p-6">
      <Toaster />

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Staff Management</h1>

        <div className="flex gap-2">

          <Button size="sm" onClick={() => navigate("/admin/AddStaff")}>
            <FontAwesomeIcon icon={faPlus} size="sm" className="mr-2" />
            Add Staff
          </Button>

        </div>
      </div>

      {/* Search + Filters Section */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-lg shadow mb-6 border dark:border-gray-800">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

          {/* Search */}
          <Input
            placeholder="Search staff..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full"
          />

          {/* Role Filter */}
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="border p-2 rounded dark:bg-gray-400"
          >
            <option value="all">All Roles</option>
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
            {/*<option value="driver">Driver</option>*/}
          </select>

          {/* Shift Filter */}
          <select
            value={filterShift}
            onChange={(e) => setFilterShift(e.target.value)}
            className="border p-2 rounded dark:bg-gray-400"
          >
            <option value="all">All Shifts</option>
            <option value="Morning">Morning</option>
            <option value="Afternoon">Afternoon</option>
            <option value="Evening">Evening</option>
            <option value="Night">Night</option>
          </select>

        </div>
      </div>

       {filteredStaff.length === 0 && (
            <div className="p-6 text-center text-gray-500 text-lg">
              No records found
            </div>
          )}



      {/* Staff Grid */}
      <div className="grid sm:grid-cols-4 lg:grid-cols-4 gap-4">
        {filteredStaff.map((s: Staff) => (
          <Card
            key={s.id}
            className="
              shadow-md border rounded-xl relative p-4
              hover:shadow-xl hover:border-blue-400
              transition-all duration-200
            "
          >
            {/* 3-DOTS MENU */}
            <div className="absolute top-2 right-2">
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <EllipsisVertical className="w-5 h-5 text-gray-600 hover:text-gray-900" />
                </DropdownMenuTrigger>

                <DropdownMenuContent className="w-40">
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => {
                      setEditing(s);
                      setEditForm({
                        id: s.id,
                        name: s.name,
                        email: s.email,
                        phone: s.phone,
                        role: s.role,
                        employeeId:
                          s.staffProfile?.employeeId ||
                          s.driverProfile?.employeeId ||
                          s.adminProfile?.employeeId ||
                          "",
                        shift: s.staffProfile?.shift || "",
                        newPassword: "",
                        confirmPassword: "",
                      });
                    }}
                  >
                    <Pencil className="w-4 h-4 mr-2 text-blue-500" /> Edit
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    className="cursor-pointer text-red-600"
                    onClick={() =>
                      confirm("Delete this staff?") && deleteMutation.mutate(s.id)
                    }
                  >
                    <Trash2 className="w-4 h-4 mr-2" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* MAIN CONTENT */}
            <div className="flex items-center gap-3 mt-2">
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-500 to-blue-700 text-white flex items-center justify-center text-lg font-bold shadow-sm">
                {s.name?.[0]?.toUpperCase() || "S"}
              </div>

              <div className="space-y-0.5">
                <p className="font-semibold text-gray-900 text-lg">
                  {formatName(s.name || "")}
                </p>

                <p className="text-sm text-gray-600">{s.username}</p>

                <p className="text-sm text-gray-700 font-medium">
                  EMP ID:&nbsp;
                  {s.staffProfile?.employeeId ||
                    s.driverProfile?.employeeId ||
                    s.adminProfile?.employeeId ||
                    "N/A"}
                </p>

                <p className="text-xs text-gray-500">
                  Role: {s.role.charAt(0).toUpperCase() + s.role.slice(1)}
                </p>
              </div>
            </div>

            <div className="mt-3 text-sm text-gray-500">
              {s.email && <p>{s.email}</p>}
              {s.phone && <p>{s.phone}</p>}
            </div>
          </Card>

        ))}
      </div>

      {/* EDIT MODAL */}
      <AnimatePresence>
        {editing && (
          <Modal onClose={() => setEditing(null)}>
            <h2 className="text-xl font-semibold mb-4">Edit Staff</h2>

            <div className="space-y-3">
              <Input
                placeholder="Name"
                value={editForm.name}
                onChange={(e) =>
                  setEditForm({ ...editForm, name: e.target.value })
                }
              />

              <Input
                placeholder="Email"
                value={editForm.email}
                onChange={(e) =>
                  setEditForm({ ...editForm, email: e.target.value })
                }
              />

              <Input
                placeholder="Phone"
                value={editForm.phone}
                onChange={(e) =>
                  setEditForm({ ...editForm, phone: e.target.value })
                }
              />

              <select
                className="p-2 rounded border dark:bg-gray-800 w-full"
                value={editForm.shift}
                onChange={(e) =>
                  setEditForm({ ...editForm, shift: e.target.value })
                }
              >
                <option value="">Select Shift</option>
                {shifts.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>

              {/* Password */}
              {!showPasswordForm ? (
                <Button
                  className="bg-yellow-500 text-white w-full"
                  onClick={() => setShowPasswordForm(true)}
                >
                  Change Password
                </Button>
              ) : (
                <div className="space-y-2 border p-3 rounded">
                  <Input
                    placeholder="New Password"
                    type="password"
                    value={editForm.newPassword}
                    onChange={(e) =>
                      setEditForm({ ...editForm, newPassword: e.target.value })
                    }
                  />

                  <Input
                    placeholder="Confirm Password"
                    type="password"
                    value={editForm.confirmPassword}
                    onChange={(e) =>
                      setEditForm({ ...editForm, confirmPassword: e.target.value })
                    }
                  />

                  <Button className="bg-green-600" onClick={handleChangePassword}>
                    Update Password
                  </Button>
                </div>
              )}

              {/* Footer */}
              <div className="flex justify-end gap-3 pt-2">
                <Button
                  className="bg-blue-600 text-white"
                  onClick={() => updateMutation.mutate(editForm)}
                >
                  Update
                </Button>

                <Button variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
