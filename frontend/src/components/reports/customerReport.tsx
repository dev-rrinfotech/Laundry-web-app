import { useQuery } from "@tanstack/react-query";
import { fetchReport } from "../../api/reports";


export default function CustomerReport() {
  const { data = [] } = useQuery({
    queryKey: ["customer-report"],
    queryFn: () => fetchReport("customers", {}),
  });

  return (
    <table className="w-full text-sm">
      <thead>
        <tr>
          <th>Name</th>
          <th>Phone</th>
          <th>Orders</th>
          <th>Total Spent</th>
        </tr>
      </thead>
      <tbody>
        {data.map((c: any) => (
          <tr key={c.phone}>
            <td>{c.name}</td>
            <td>{c.phone}</td>
            <td>{c.totalOrders}</td>
            <td>₹{c.totalSpent}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
