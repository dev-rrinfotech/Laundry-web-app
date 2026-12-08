import { useQuery } from "@tanstack/react-query";
import { fetchReport } from "../../api/reports";

export default function SalesReport() {
  const { data = [] } = useQuery({
    queryKey: ["sales-report"],
    queryFn: () => fetchReport("sales", {}),
  });

  return (
    <table className="w-full text-sm border">
      <thead>
        <tr className="bg-muted">
          <th>Order</th>
          <th>Total</th>
          <th>Status</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        {data.map((r: any) => (
          <tr key={r.id}>
            <td>{r.orderCode}</td>
            <td>₹{r.total}</td>
            <td>{r.paymentStatus}</td>
            <td>{new Date(r.createdAt).toLocaleDateString()}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
