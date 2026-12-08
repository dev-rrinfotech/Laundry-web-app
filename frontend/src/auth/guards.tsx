// Guard: safe and visible during redirects
import React from "react";
import { Navigate } from "react-router-dom";
import { parseJwt } from "../auth/token";
// import type { AuthClaims } from "../auth/token";

// read fresh token inside guards
export function ProtectedRoute({ children }: { children: React.JSX.Element }) {
  const token = localStorage.getItem("authToken") || undefined;
  if (!token) return <Navigate to="/store/login" replace />;
  const claims = parseJwt(token);
  if (!claims) return <Navigate to="/store/login" replace />;
  return children;
}

export function RequireAdmin({ children }: { children: React.JSX.Element }) {
  const token = localStorage.getItem("authToken") || undefined;
  if (!token) return <Navigate to="/store/login" replace />;
  const claims = parseJwt(token);
  if (!claims || claims.role !== "admin") return <Navigate to="/store/login" replace />;
  return children;
}



