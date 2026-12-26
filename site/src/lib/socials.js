// ساخت لینک شبکه‌های اجتماعی از تنظیمات سایت (مقادیر پنل مدیریت می‌تونن آیدی،
// لینک کامل یا شماره تلفن باشن؛ همه حالت‌ها نرمال‌سازی می‌شن.)

function toLatinDigits(value) {
  return String(value ?? '')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

function cleanHandle(raw) {
  const value = toLatinDigits(raw).trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return { url: value };

  const stripped = value
    .replace(/^@+/, '')
    .replace(/^(www\.)?(instagram\.com|t\.me|telegram\.me)\//i, '');
  const handle = stripped.split(/[/?#\s]/)[0].replace(/^@+/, '');
  return handle ? { handle } : null;
}

function whatsappHref(raw) {
  let value = toLatinDigits(raw).trim();
  if (!value) return null;

  const waMe = value.match(/wa\.me\/(\d+)/i);
  const phoneParam = value.match(/[?&]phone=(\d+)/i);
  let digits = (waMe?.[1] || phoneParam?.[1] || value).replace(/\D/g, '');
  if (!digits) return null;

  if (digits.startsWith('0098')) digits = `98${digits.slice(4)}`;
  else if (digits.startsWith('0')) digits = `98${digits.slice(1)}`;
  else if (!digits.startsWith('98')) digits = `98${digits}`;

  return `https://wa.me/${digits}`;
}

export function buildSocials(settings = {}) {
  const socials = [];

  if (settings.instagram?.trim()) {
    const cleaned = cleanHandle(settings.instagram);
    if (cleaned) {
      socials.push({
        key: 'instagram',
        label: 'اینستاگرام',
        href: cleaned.url || `https://instagram.com/${cleaned.handle}`,
      });
    }
  }

  if (settings.telegram?.trim()) {
    const cleaned = cleanHandle(settings.telegram);
    if (cleaned) {
      socials.push({
        key: 'telegram',
        label: 'تلگرام',
        href: cleaned.url || `https://t.me/${cleaned.handle}`,
      });
    }
  }

  if (settings.whatsapp?.trim()) {
    const href = whatsappHref(settings.whatsapp);
    if (href) socials.push({ key: 'whatsapp', label: 'واتساپ', href });
  }

  return socials;
}
