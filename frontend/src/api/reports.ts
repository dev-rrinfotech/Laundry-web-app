import { api } from "./index";

export const fetchReport = (path: string, params: any) =>
  api.get(`/admin/reports/${path}`, { params }).then(res => res.data);
