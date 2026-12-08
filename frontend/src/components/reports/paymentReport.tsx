import { useQuery } from "@tanstack/react-query";
import { fetchReport } from "../../api/reports";


export default function PaymentReport() {
  const { data = [] } = useQuery({
    queryKey: ["payment-report"],
    queryFn: () => fetchReport("payments", {}),
  });

  return (
    <table className="w-full text-sm">
      <thead>
        <tr>
          <th>Order</th>
          <th>Method</th>
          <th>Amount</th>
        </tr>
      </thead>
      <tbody>
        {data.map((p: any) => (
          <tr key={p.orderCode}>
            <td>{p.orderCode}</td>
            <td>{p.payments?.paymentMethod}</td>
            <td>₹{p.total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
