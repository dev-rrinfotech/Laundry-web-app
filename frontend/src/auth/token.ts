export type Role = "customer" | "staff" | "admin" | "driver" | "superadmin";

export type AuthClaims = {
  id: number;
  role: Role;
  branchId: number | null;
  storeId: number | null;
  type: string | null; // e.g., "HEAD"
};

export function parseJwt(token: string): AuthClaims | null {
  try {
    const [, payload] = token.split(".");
    const json = JSON.parse(atob(payload));
    return json as AuthClaims;
  } catch {
    return null;
  }
}

export interface StaffProfile {
  id: number;
  userId: number;
  employeeId?: string | null;
  shift?: string | null;
  assignedOrders?: any | null; // JSON in Prisma - keep flexible
}

export interface User {
  id: number;
  name?: string | null;
  username: string;
  email?: string | null;
  phone?: string | null;
  role: Role;
  branchId?: number | null;
  createdAt: string;
  updatedAt: string;
  staffProfile?: StaffProfile | null;
}