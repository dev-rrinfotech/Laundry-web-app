import { useQuery } from "@tanstack/react-query";
import { api } from "../api";

export function useMinOrderAmt(branchId: number, token: string) {
  return useQuery({
    queryKey: ["branchSettings", branchId], 
    queryFn: async () => {
      const res = await api.get(`/admin/settings/${branchId}/general`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    select: (data) => ({
      minimumOrderAmount: Number(data.minimumOrderAmount ?? 0),
    }),
  });
}

export function useInvoiceTerms(branchId: number, token: string) {
  return useQuery({
    queryKey: ["branchSettings", branchId], 
    queryFn: async () => {
      const res = await api.get(`/admin/settings/${branchId}/general`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    select: (data) => ({
      invoiceTerms: data.invoiceTerms ?? "",
    }),
  });
}

export function useReceiptOption(branchId: number, token: string) {
  return useQuery({
    queryKey: ["branchSettings", branchId], 
    queryFn: async () => {
      const res = await api.get(`/admin/settings/${branchId}/general`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    select: (data) => ({
      receiptEnabled: Boolean(data.receiptEnabled),
      autoDownloadReceipt: Boolean(data.autoDownloadReceipt),
      autoPrintReceipt: Boolean(data.autoPrintReceipt),
    }),
  });
}

export function useDiscount(branchId: number, token: string) {
  return useQuery({
    queryKey: ["branchSettings", branchId], 
    queryFn: async () => {
      const res = await api.get(`/admin/settings/${branchId}/general`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    select: (data) => ({
      discount: data.discountEnabled ?? "",
      discountPercent: data.discountPercent ?? "",
    }),
  });
}

export function useInvoiceOption(branchId: number, token: string) {
  return useQuery({
    queryKey: ["branchSettings", branchId], 
    queryFn: async () => {
      const res = await api.get(`/admin/settings/${branchId}/general`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    },
    select: (data) => ({
      invoiceLayout: data.invoiceLayout ?? "80mm",
      autoDownloadInvoice: data.autoDownloadInvoice === true,
      autoPrintInvoice: data.autoPrintInvoice === true,

    }),
  });
}
      