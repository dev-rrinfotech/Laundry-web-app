import { useQuery } from "@tanstack/react-query";
import { api } from "../api";

export function useTax(branchId: number, token: string) {
  return useQuery({
    queryKey: ["taxSettings", branchId],
    queryFn: async () => {
      const res = await api.get(`/admin/settings/${branchId}/general`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    select: (data) => ({
      cgstPercent: Number(data.cgstPercent ?? 0),
      sgstPercent: Number(data.sgstPercent ?? 0),  
    }),
  });
}
