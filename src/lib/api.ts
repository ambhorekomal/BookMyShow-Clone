const API_URL = import.meta.env.VITE_API_URL || '';

const AUTH_TOKEN_KEY = 'auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
  else localStorage.removeItem(AUTH_TOKEN_KEY);
}

export function getAuthHeaders(accessToken?: string | null): HeadersInit {
  const token = accessToken ?? getStoredToken();
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (token) (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  return headers;
}

export async function apiFetch(path: string, options: RequestInit & { accessToken?: string | null } = {}) {
  const { accessToken, ...fetchOptions } = options;
  if (!API_URL) throw new Error('VITE_API_URL is not set');
  const url = `${API_URL}${path}`;
  const res = await fetch(url, {
    ...fetchOptions,
    headers: { ...getAuthHeaders(accessToken), ...(fetchOptions.headers as object) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}
