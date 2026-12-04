/**
 * EcoReportes API Client
 * Centraliza las peticiones HTTP al backend NestJS (http://localhost:3005/api/v1)
 */

export const API_BASE_URL =
  typeof window !== 'undefined'
    ? (window.location.protocol === 'https:' || (window.location.port !== '3006' && window.location.port !== '3000'))
      ? `${window.location.origin}/api/v1`
      : `http://${window.location.hostname}:3005/api/v1`
    : 'http://localhost:3005/api/v1';

export const BACKEND_URL =
  typeof window !== 'undefined'
    ? (window.location.protocol === 'https:' || (window.location.port !== '3006' && window.location.port !== '3000'))
      ? window.location.origin
      : `http://${window.location.hostname}:3005`
    : 'http://localhost:3005';

export function getAuthToken(): string | null {
  return localStorage.getItem('ecoreportes_token');
}

export function setAuthToken(token: string) {
  localStorage.setItem('ecoreportes_token', token);
}

export function removeAuthToken() {
  localStorage.removeItem('ecoreportes_token');
  localStorage.removeItem('ecoreportes_user');
}

export function getStoredUser(): any | null {
  const raw = localStorage.getItem('ecoreportes_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStoredUser(user: any) {
  localStorage.setItem('ecoreportes_user', JSON.stringify(user));
}

export async function apiFetch<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; message?: string; error?: string; [key: string]: any }> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Si no es FormData, fijar Content-Type json por defecto
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${cleanEndpoint}`;

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errorMessage =
        data.message || data.error || `Error HTTP ${res.status}: ${res.statusText}`;
      return {
        success: false,
        error: typeof errorMessage === 'object' ? JSON.stringify(errorMessage) : errorMessage,
        statusCode: res.status,
        ...data,
      };
    }

    return data;
  } catch (err: any) {
    return {
      success: false,
      error: `No se pudo conectar al servidor EcoReportes (${API_BASE_URL}). Verifique que el backend esté activo.`,
    };
  }
}
