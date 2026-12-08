import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../../api/index";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Separator } from "../../components/ui/separator";
import { User2, Users, Truck } from "lucide-react";

interface AssignUser {
  id: number;
  name: string;
  role: string;
}


export default function OrderAssign() {
  const { id } = useParams();
const [staff, setStaff] = useState<AssignUser[]>([]);
const [drivers, setDrivers] = useState<AssignUser[]>([]);

const [selectedStaff, setSelectedStaff] = useState<number | null>(null);
const [selectedDriver, setSelectedDriver] = useState<number | null>(null);


  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);

  // Fetch order + assignable users
  useEffect(() => {
    async function load() {
      const orderRes = await api.get(`admin/orders/${id}`);
      setOrder(orderRes.data);

      const usersRes = await api.get(`admin/orders/${id}/assignable-users`);
      setStaff(usersRes.data.staff || []);
      setDrivers(usersRes.data.drivers || []);

      setLoading(false);
    }

    load();
  }, [id]);

  if (loading) return <p className="p-5">Loading...</p>;

  const assignOrder = async () => {
    await api.post(`admin/orders/${id}/assign`, {
      staffId: selectedStaff,
      driverId: selectedDriver,
    });

    alert("Order assigned successfully!");
  };

  return (
    <div className="p-6 w-full space-y-6">
      <h1 className="text-2xl font-semibold">Assign Order #{order?.id}</h1>

      <div className="grid grid-cols-12 gap-6">
        {/* LEFT SIDE - Details */}
        <div className="col-span-8 space-y-6">

          {/* Order Information */}
          <Card className="p-5 shadow-md">
            <h2 className="text-lg font-semibold mb-4">Order Summary</h2>

            <p className="text-sm">
              <b>Customer:</b> {order?.customer?.name}
            </p>
            <p className="text-sm">
              <b>Status:</b> {order?.status}
            </p>
            <p className="text-sm">
              <b>Total:</b> ₹{order?.total}
            </p>
          </Card>

          {/* Staff List */}
          <Card className="p-5 shadow-md">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Users className="w-5 h-5" /> Assign Staff
            </h2>

            <Separator className="my-3" />

            <div className="grid grid-cols-2 gap-4">
              {(staff || []).length === 0 && (
                <p className="text-gray-500">No staff available</p>
              )}

              {(staff || []).map((s: any) => (
                <div
                  key={s.id}
                  onClick={() => setSelectedStaff(s.id)}
                  className={`p-4 border rounded-xl cursor-pointer transition hover:bg-blue-50 ${
                    selectedStaff === s.id ? "border-blue-600 bg-blue-100" : ""
                  }`}
                >
                  <h3 className="font-medium flex items-center gap-2">
                    <User2 className="w-4 h-4" /> {s.name}
                  </h3>
                  <p className="text-xs text-gray-500">Staff</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Driver List */}
          <Card className="p-5 shadow-md">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Truck className="w-5 h-5" /> Assign Driver
            </h2>

            <Separator className="my-3" />

            <div className="grid grid-cols-2 gap-4">
              {(drivers || []).length === 0 && (
                <p className="text-gray-500">No drivers available</p>
              )}

              {(drivers || []).map((d: any) => (
                <div
                  key={d.id}
                  onClick={() => setSelectedDriver(d.id)}
                  className={`p-4 border rounded-xl cursor-pointer transition hover:bg-green-50 ${
                    selectedDriver === d.id ? "border-green-600 bg-green-100" : ""
                  }`}
                >
                  <h3 className="font-medium flex items-center gap-2">
                    <User2 className="w-4 h-4" /> {d.name}
                  </h3>
                  <p className="text-xs text-gray-500">Driver</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* RIGHT SIDE - Summary + Submit */}
        <div className="col-span-4">
          <Card className="p-5 shadow-xl sticky top-5">
            <h2 className="text-lg font-semibold mb-4">Assignment</h2>

            <p>
              <b>Selected Staff:</b>{" "}
              {selectedStaff
                ? staff.find((s: any) => s.id === selectedStaff)?.name
                : "None"}
            </p>

            <p className="mt-2">
              <b>Selected Driver:</b>{" "}
              {selectedDriver
                ? drivers.find((d: any) => d.id === selectedDriver)?.name
                : "None"}
            </p>

            <Button
              className="w-full mt-4 bg-blue-600 hover:bg-blue-700"
              onClick={assignOrder}
            >
              Assign Now
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
