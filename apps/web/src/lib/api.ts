export const API_URL = "http://127.0.0.1:8000";

export const TYPE_LABELS: Record<string, string> = {
  support: "Customer support",
  data_analysis: "Data analysis",
  marketing: "Marketing",
  sales: "Sales",
  email_crm: "Email and CRM",
};

export function getToken(): string | null {
  return typeof window === "undefined" ? null : localStorage.getItem("token");
}
export function setToken(token: string) {
  localStorage.setItem("token", token);
}
export function clearToken() {
  localStorage.removeItem("token");
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (res.status === 401 && typeof window !== "undefined") {
    clearToken();
    window.location.href = "/login";
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(typeof body.detail === "string" ? body.detail : `Request failed (${res.status})`);
  }
  return res.json();
}