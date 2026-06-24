export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export function getToken(): string | null {
  return typeof window !== "undefined" ? localStorage.getItem("token") : null;
}

type ApiOpts = RequestInit & { json?: unknown };

// fetch wrapper that attaches the bearer token and JSON body
export async function apiFetch(path: string, opts: ApiOpts = {}) {
  const { json, headers, ...rest } = opts;
  const h: Record<string, string> = { ...(headers as Record<string, string>) };
  const token = getToken();
  if (token) h["Authorization"] = `Bearer ${token}`;
  let body = rest.body;
  if (json !== undefined) {
    h["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  }
  return fetch(`${API_URL}${path}`, { ...rest, headers: h, body });
}
