const API_BASE = '/api';

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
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

export const submitLead = (payload, token) =>
  request('/public/leads', { method: 'POST', token, body: JSON.stringify(payload) });

export const checkDiscount = (code, courseId) =>
  request(`/public/discounts/${encodeURIComponent(code)}${courseId ? `?courseId=${courseId}` : ''}`);

// حساب دانشجویی
export const registerStudent = (payload) =>
  request('/student/register', { method: 'POST', body: JSON.stringify(payload) });

export const loginStudent = (payload) =>
  request('/student/login', { method: 'POST', body: JSON.stringify(payload) });

export const fetchStudentMe = (token) => request('/student/me', { token });

export const fetchStudentProfile = (token) => request('/student/profile', { token });

export const updateStudentProfile = (token, payload) =>
  request('/student/profile', { method: 'PATCH', token, body: JSON.stringify(payload) });

export const changeStudentPassword = (token, payload) =>
  request('/student/password', { method: 'PATCH', token, body: JSON.stringify(payload) });

export const logoutStudent = (token) => request('/student/logout', { method: 'POST', token });

export function imageUrl(image) {
  if (!image) return '';
  if (/^https?:\/\//i.test(image) || image.startsWith('/uploads')) return image;
  return `/site-images/${image.replace(/^\/+/, '')}`;
}
