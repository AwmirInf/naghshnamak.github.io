export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'شناسه نامعتبر است');
  return id;
}

export function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function toLatinDigits(value) {
  return String(value ?? '')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

// شماره موبایل ایران به فرم یکتا برمی‌گرده: 09xxxxxxxxx (لاتین، بدون فاصله و کد کشور)
export function normalizePhone(value) {
  let digits = toLatinDigits(value).replace(/\D/g, '');
  if (digits.startsWith('0098')) digits = digits.slice(2);
  if (digits.startsWith('98') && digits.length === 12) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith('9')) digits = `0${digits}`;
  return digits;
}

export function finalPrice(price, discountPercent) {
  const base = Number(price) || 0;
  const percent = Math.min(Math.max(Number(discountPercent) || 0, 0), 100);
  return Math.round(base - (base * percent) / 100);
}

export function publicCourse(course) {
  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    type: course.type,
    departmentSlug: course.department?.slug ?? null,
    summary: course.summary,
    image: course.image,
    price: course.price,
    discountPercent: course.discountPercent,
    finalPrice: finalPrice(course.price, course.discountPercent),
    durationText: course.durationText,
    scheduleText: course.scheduleText,
    capacity: course.capacity,
    isFeatured: course.isFeatured,
  };
}
