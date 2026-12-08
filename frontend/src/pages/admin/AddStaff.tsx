import { useState, useEffect } from "react";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import { api } from "../../api";
import { parseJwt } from "../../auth/token";
import { useNavigate } from "react-router-dom";

export default function AddStaff() {
  const navigate = useNavigate();
  const token = localStorage.getItem("authToken");
  const decoded = token ? parseJwt(token) : null;
  const branchId = decoded?.branchId;

  const [loading, setLoading] = useState(false);
  const [autoEmployeeId, setAutoEmployeeId] = useState("");

  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    role: "staff",
    shift: "",
  });

  // =======================================
  //  Fetch Next Available Employee ID
  // =======================================


  useEffect(() => {
    if (!branchId) return;

    (async () => {
      try {
        const res = await api.get(`/admin/auth/next-employee-id/${branchId}`);
        setAutoEmployeeId(res.data.nextId);
      } catch (err) {
        console.error("Failed to load next employee ID");
      }
    })();
  }, [branchId]);


  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!form.name || !form.username || !form.password) {
      alert("Name, Username & Password are required");
      return;
    }

    setLoading(true);

    try {
      await api.post(`/admin/auth/signup`, {
        user: {
          name: form.name,
          username: form.username,
          email: form.email || null,
          phone: form.phone || null,
          password: form.password,
          role: form.role,
          branchId,
        },
        staffProfile: {
          employeeId: autoEmployeeId, // use auto-generated id
          shift: form.shift || null,
        },
      });

      alert("Staff added successfully");
      navigate(-1);
    } catch (err: any) {
      alert(err?.response?.data?.error || "Failed to add staff");
    } finally {
      setLoading(false);
    }
  };

  // =======================
  // UI
  // =======================
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">➕ Add Staff</h1>

      <form
        onSubmit={submit}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white dark:bg-gray-400 p-4 rounded-xl shadow border"
      >
        <Input
          placeholder="Employee ID"
          value={autoEmployeeId}
          readOnly
          className="bg-gray-100 font-semibold"
        />

        <Input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />

        <Input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />

        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          className="p-2 rounded border dark:bg-gray-400"
        >
          <option value="staff">STAFF</option>
          <option value="admin">ADMIN</option>
          {/*<option value="driver">DRIVER</option>*/}
        </select>

        <select
          value={form.shift}
          onChange={(e) => setForm({ ...form, shift: e.target.value })}
          className="p-2 rounded border dark:bg-gray-400"
        >
          <option value="">Select Shift</option>
          <option value="Morning">Morning</option>
          <option value="Afternoon">Afternoon</option>
          <option value="Evening">Evening</option>
          <option value="Night">Night</option>
        </select>

        <div className="col-span-3 flex gap-3 mt-4">
          <Button type="submit" className="bg-blue-600 text-white" disabled={loading}>
            {loading ? "Saving..." : "Add Staff"}
          </Button>
          <Button variant="outline" type="button" onClick={() => navigate(-1)}>
            Back
          </Button>
        </div>
      </form>
    </div>
  );
}
