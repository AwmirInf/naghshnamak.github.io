const TOKEN_KEY = 'nn_admin_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function api(path, { method = 'GET', body, formData } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError('ارتباط با سرور برقرار نشد', 0);
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401) {
      setToken(null);
      window.dispatchEvent(new Event('nn:unauthorized'));
    }
    const details = Array.isArray(data.details) ? data.details.map((d) => d.message).join('، ') : null;
    throw new ApiError(details ? `${data.message}: ${details}` : data.message || 'خطا در انجام درخواست', res.status, data.details);
  }

  return data;
}

export const apiGet = (path) => api(path);
export const apiPost = (path, body) => api(path, { method: 'POST', body });
export const apiPatch = (path, body) => api(path, { method: 'PATCH', body });
export const apiPut = (path, body) => api(path, { method: 'PUT', body });
export const apiDelete = (path) => api(path, { method: 'DELETE' });

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('file', file);
  return api('/uploads', { method: 'POST', formData });
}

export function imageUrl(image) {
  if (!image) return '';
  if (/^https?:\/\//i.test(image) || image.startsWith('/uploads')) return image;
  return `/site-images/${image.replace(/^\/+/, '')}`;
}
