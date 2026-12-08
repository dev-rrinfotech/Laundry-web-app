import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { getCurrencySymbol } from "../utils/currency";

export function useCurrency(branchId: number, token: string) {
  return useQuery({
    queryKey: ["generalSettings", branchId], 
    queryFn: async () => {
      const res = await api.get(`/admin/settings/${branchId}/general`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    select: (data) => ({
      currencyCode: data.currency,
      currencySymbol: getCurrencySymbol(data.currency),
    }),
  });
}
