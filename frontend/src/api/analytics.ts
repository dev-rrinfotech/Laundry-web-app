import { api } from "./index";

export const fetchAnalytics = async (
  url: string,
  params?: Record<string, any>
) => {
  const token = localStorage.getItem("authToken");
  const res = await api.get(url, {
    params,
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};
