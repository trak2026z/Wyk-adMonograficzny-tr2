// frontend/src/lib/api.ts

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";


export function buildQueryString(
  params: Record<string, string | number | boolean | null | undefined>
): string {
  const qs = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    qs.set(key, String(value));
  }

  const s = qs.toString();
  return s ? `?${s}` : "";
}


export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}


export async function apiFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${API_URL}${path}`;
  return fetch(url, { ...options, headers });
}
