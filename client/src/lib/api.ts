const BASE = '/api';

function token() {
  return localStorage.getItem('grove_token');
}

export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options.headers as any) };
  const t = token();
  if (t) headers.Authorization = `Bearer ${t}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Xəta: ${res.status}`);
  return data as T;
}

export const get = <T = any>(p: string) => api<T>(p);
export const post = <T = any>(p: string, body?: any) => api<T>(p, { method: 'POST', body: JSON.stringify(body || {}) });
export const patch = <T = any>(p: string, body?: any) => api<T>(p, { method: 'PATCH', body: JSON.stringify(body || {}) });
export const del = <T = any>(p: string) => api<T>(p, { method: 'DELETE' });

// Only these image types are accepted anywhere in the app.
export const ACCEPT_IMAGE = '.png,.jpg,.jpeg,image/png,image/jpeg';

// True if the file is a PNG/JPG/JPEG (checked by extension, and by MIME when set).
export function isAllowedImage(file: File): boolean {
  const okExt = /\.(png|jpe?g)$/i.test(file.name);
  const okType = file.type === '' || ['image/png', 'image/jpeg', 'image/jpg'].includes(file.type);
  return okExt && okType;
}

// Read a File into a data URL (used for photo proofs / avatars).
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
