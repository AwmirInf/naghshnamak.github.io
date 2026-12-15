export const tomanFormatter = new Intl.NumberFormat('fa-IR');

export function formatToman(value) {
  const number = Number(value) || 0;
  if (!number) return 'توافقی';
  return `${tomanFormatter.format(number)} تومان`;
}

export function formatNumber(value) {
  return tomanFormatter.format(Number(value) || 0);
}

export function formatDate(value) {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  } catch {
    return '—';
  }
}

export function formatDateShort(value) {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(value));
  } catch {
    return '—';
  }
}

export function toDateTimeLocal(value) {
  if (!value) return '';
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
