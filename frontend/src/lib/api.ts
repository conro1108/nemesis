const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export async function api<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || res.statusText);
  }

  return res.json();
}

// Hook-friendly wrapper that gets token from Clerk
export function createApiClient(getToken: () => Promise<string | null>) {
  return {
    get: <T>(path: string) =>
      getToken().then((token) => api<T>(path, {}, token)),
    post: <T>(path: string, body?: unknown) =>
      getToken().then((token) =>
        api<T>(path, { method: 'POST', body: JSON.stringify(body) }, token),
      ),
    delete: <T>(path: string) =>
      getToken().then((token) => api<T>(path, { method: 'DELETE' }, token)),
  };
}
