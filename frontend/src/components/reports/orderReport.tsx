import { useQuery } from "@tanstack/react-query";
import { fetchReport } from "../../api/reports";

export default function OrderReport() {
  const { data = [] } = useQuery({
    queryKey: ["order-report"],
    queryFn: () => fetchReport("orders", {}),
  });

  return (
    <table className="w-full text-sm">
      <thead>
        <tr>
          <th>Order</th>
          <th>Status</th>
          <th>Total</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        {data.map((o: any) => (
          <tr key={o.orderCode}>
            <td>{o.orderCode}</td>
            <td>{o.status}</td>
            <td>{o.total}</td>
            <td>{new Date(o.createdAt).toLocaleDateString()}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
