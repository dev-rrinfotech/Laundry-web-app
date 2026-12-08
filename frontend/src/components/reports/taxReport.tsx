import { useQuery } from "@tanstack/react-query";
import { fetchReport } from "../../api/reports";

export default function TaxReport() {
  const { data = [] } = useQuery({
    queryKey: ["tax-report"],
    queryFn: () => fetchReport("tax", {}),
  });

  return (
    <table className="w-full text-sm">
      <thead>
        <tr>
          <th>Order</th>
          <th>Subtotal</th>
          <th>CGST</th>
          <th>SGST</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        {data.map((t: any) => (
          <tr key={t.orderCode}>
            <td>{t.orderCode}</td>
            <td>{t.subtotal}</td>
            <td>{t.cgst}</td>
            <td>{t.sgst}</td>
            <td>{t.total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
