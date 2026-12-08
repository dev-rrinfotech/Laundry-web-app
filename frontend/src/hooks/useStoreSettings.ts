import { useQuery } from "@tanstack/react-query";
import { api } from "../api";

export function useStoreSettings(branchId: number, token: string) {
  return useQuery({
    queryKey: ["storeSettings", branchId], 
    queryFn: async () => {
      const res = await api.get(`/admin/settings/${branchId}/store`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    select: (data) => ({
      storeName: (data.name ?? 0),
      storeLogo: (data.logo ?? 0),
      storeAddress: (data.address ?? 0),
      storePhone: Number(data.phone ?? 0),
      storeGstNumber: (data.gstNumber ?? 0)
    }),
  });
}
