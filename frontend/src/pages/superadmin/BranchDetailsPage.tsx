import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../../api";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Badge } from "../../components/ui/badge";
import { Card, CardContent } from "../../components/ui/card";
import { ArrowLeft } from "lucide-react";
import { resolveIconPath } from "../../utils/resolveIconPath";

/* ================= TYPES ================= */

type Branch = {
  id: number;
  storeId: number;
  name: string;
  logo?: string;
  code: string;
  phone?: string;
  secondaryPhone?: string;
  email?: string;
  address?: string;
  gstNumber?: string;
  latitude?: number;
  longitude?: number;
  openingTime?: string;
  closingTime?: string;
  timezone?: string;
  isActive: boolean;
  createdAt: string;
};

type BranchStats = {
  orders: number;
  revenue: number;
  cgst: number;
  sgst: number;
  users: number;
};

/* ================= UI HELPERS ================= */

function StatCard({
  title,
  value,
  color,
}: {
  title: string;
  value: string | number;
  color?: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className={`text-2xl font-semibold mt-1 ${color ?? ""}`}>
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

/* ================= PAGE ================= */

export default function BranchDetailsPage() {
  const { branchId } = useParams();
  const navigate = useNavigate();

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";

  let decoded: any = null;
  try {
    if (token) decoded = JSON.parse(atob(token.split(".")[1]));
  } catch {}

  const [branch, setBranch] = useState<Branch | null>(null);
  const [form, setForm] = useState<Partial<Branch>>({});
  const [stats, setStats] = useState<BranchStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);


  /* ================= CALCULATIONS ================= */

  const subTotal = stats?.revenue ?? 0;
  const cgst = stats?.cgst ?? 0;
  const sgst = stats?.sgst ?? 0;
  const grossRevenue = subTotal + cgst + sgst;

  /* ================= EFFECTS ================= */

  useEffect(() => {
    fetchBranch();
    fetchStats();
  }, []);

  /* ================= API ================= */

  const fetchBranch = async () => {
    
    try {
      const res = await api.get(`/superadmin/branches/${branchId}`);
      setBranch(res.data);
      setForm(res.data);
      
    } catch {
      alert("Failed to load branch");
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await api.get(`/superadmin/branches/${branchId}/stats`);
      setStats(res.data);
    } catch {
      console.error("Failed to load stats");
    }
  };

  const updateBranch = async () => {
    try {
      await api.put(`/superadmin/branches/${branchId}`, form);
      setEditMode(false);
      fetchBranch();
    } catch {
      alert("Failed to update branch");
    }
  };

  const toggleStatus = async () => {
    if (!branch) return;
    if (!confirm(branch.isActive ? "Disable this branch?" : "Enable this branch?")) return;

    try {
      await api.patch(`/superadmin/branches/${branchId}/status`, {
        isActive: !branch.isActive,
      });
      fetchBranch();
    } catch {
      alert("Failed to update status");
    }
  };

  /* ================= LOGO UPLOAD ================= */
const uploadLogo = async (file: File) => {
  try {
    setUploadingLogo(true);

    const fd = new FormData();
    fd.append("file", file);

    const res = await api.post("/upload", fd, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    //  ONLY store locally, DO NOT save to DB yet
    setForm((prev) => ({
      ...prev,
      logo: res.data.url,
    }));

  } catch (error) {
    console.error(error);
    alert("Logo upload failed");
  } finally {
    setUploadingLogo(false);
  }
};



  const onLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    uploadLogo(file);
  };

  const absoluteLogoUrl = (path?: string | null) => {
    if (!path) return null;
    const resolved = resolveIconPath(path);
    if (!resolved) return null;
    if (resolved.startsWith("http")) return resolved;
    return `${import.meta.env.VITE_APP_API_URL}${resolved.startsWith("/") ? "" : "/"}${resolved}`;
  };

  if (loading) return <div>Loading...</div>;
  if (!branch) return <div>Branch not found</div>;

  /* ================= UI ================= */

  return (
    <div className="p-6 space-y-6">

      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft size={18} />
          </Button>

          {branch.logo && (
            <img
              src={absoluteLogoUrl(branch.logo) || ""}
              className="w-14 h-14 object-contain"
              alt="Branch Logo"
            />
          )}

          <h1 className="text-xl font-semibold">{branch.name}</h1>

          <Badge variant={branch.isActive ? "success" : "destructive"}>
            {branch.isActive ? "ACTIVE" : "INACTIVE"}
          </Badge>
        </div>

        {!editMode && (
          <div className="flex gap-2">
            <Button onClick={() => setEditMode(true)}>Edit</Button>
            <Button
              className={
                branch.isActive
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-green-600 hover:bg-green-700"
              }
              onClick={toggleStatus}
            >
              {branch.isActive ? "Disable" : "Enable"}
            </Button>
          </div>
        )}
      </div>

      {/* STATS */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="Orders" value={stats.orders} />
          <StatCard title="Gross Revenue (₹)" value={grossRevenue.toFixed(2)} color="text-green-600" />
          <StatCard title="Active Users" value={stats.users} />
        </div>
      )}

      {/* VIEW */}
      {!editMode && (
        <Card>
          <CardContent className="p-6 grid grid-cols-2 gap-4 text-sm">
            <div><b>Code:</b> {branch.code}</div>
            <div><b>Phone:</b> {branch.phone || "-"}</div>
            <div><b>Email:</b> {branch.email || "-"}</div>
            <div><b>GST:</b> {branch.gstNumber || "-"}</div>

            <div className="col-span-2">
              <b>Address:</b>
              <div className="text-muted-foreground whitespace-pre-line">
                {branch.address || "-"}
              </div>
            </div>

            <div><b>Working Hours:</b> {branch.openingTime} – {branch.closingTime}</div>
            <div><b>Timezone:</b> {branch.timezone || "-"}</div>

            <div className="col-span-2">
              <b>Created At:</b> {new Date(branch.createdAt).toLocaleString()}
            </div>
          </CardContent>
        </Card>
      )}

      {/* EDIT */}
      {editMode && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">

              {/* LOGO */}
              <div className="col-span-2 flex items-center gap-4">
                {form.logo && (
                  <img
                    src={absoluteLogoUrl(form.logo) || ""}
                    className="w-20 h-20 border rounded object-contain"
                    alt="Logo"
                  />
                )}

                <label>
                  <input
                    ref={fileRef}
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={onLogoChange}
                    />

                    <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploadingLogo || !branch.isActive}
                    >
                    Upload Logo
                    </Button>

                  <p className="text-xs text-muted-foreground mt-1">
                
                  </p>
                </label>
              </div>

              <Input placeholder="Branch Name" value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Input placeholder="Phone" value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <Input placeholder="Secondary Phone" value={form.secondaryPhone || ""} onChange={(e) => setForm({ ...form, secondaryPhone: e.target.value })} />
              <Input placeholder="Email" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <Textarea className="col-span-2" placeholder="Address" value={form.address || ""} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              <Input placeholder="GST Number" value={form.gstNumber || ""} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} />
              <Input placeholder="Opening Time" value={form.openingTime || ""} onChange={(e) => setForm({ ...form, openingTime: e.target.value })} />
              <Input placeholder="Closing Time" value={form.closingTime || ""} onChange={(e) => setForm({ ...form, closingTime: e.target.value })} />
              <Input placeholder="Timezone" value={form.timezone || ""} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
            </div>

            <div className="flex gap-3">
              <Button onClick={updateBranch}>Save Changes</Button>
              <Button variant="outline" onClick={() => { setEditMode(false); setForm(branch); }}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
