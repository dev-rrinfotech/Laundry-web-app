// src/utils/resolveIconPath.ts
export function resolveIconPath(icon: string | null): string | null {
  if (!icon) return null;

  // Uploaded file -> stored at /uploads/...
  if (icon.startsWith("/uploads")) {
    // Prefer VITE_API_URL, fall back to empty string
    const base = (import.meta as any).env?.VITE_API_URL || "";
    return `${base}${icon}`;
  }

  // Default icons stored in public/icons/<key>.png
  return `/icons/${icon}.png`;
}
