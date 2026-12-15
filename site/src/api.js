const API_BASE = '/api';

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error('ارتباط با سرور برقرار نشد');
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const details = Array.isArray(data.details) ? data.details.map((item) => item.message).join('، ') : '';
    throw new Error(details ? `${data.message}: ${details}` : data.message || 'خطا در انجام درخواست');
  }

  return data;
}

export const fetchSiteContent = () => request('/public/site');

export const fetchCourse = (slug) => request(`/public/courses/${encodeURIComponent(slug)}`);

export const submitLead = (payload) =>
  request('/public/leads', { method: 'POST', body: JSON.stringify(payload) });

export function imageUrl(image) {
  if (!image) return '';
  if (/^https?:\/\//i.test(image) || image.startsWith('/uploads')) return image;
  return `/site-images/${image.replace(/^\/+/, '')}`;
}
