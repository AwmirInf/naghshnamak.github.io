const numberFormatter = new Intl.NumberFormat('fa-IR');

export function formatNumber(value) {
  return numberFormatter.format(Number(value) || 0);
}

export function formatToman(value) {
  const number = Number(value) || 0;
  if (!number) return 'توافقی';
  return `${numberFormatter.format(number)} تومان`;
}

export function formatPrice(value) {
  const number = Number(value) || 0;
  return number ? `${numberFormatter.format(number)} تومان` : 'شهریه توافقی';
}

export function formatDate(value) {
  if (!value) return '';
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(value));
  } catch {
    return '';
  }
}
