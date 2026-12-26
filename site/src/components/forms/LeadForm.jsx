import { useEffect, useState } from 'react';
import { submitLead, checkDiscount } from '../../lib/api.js';
import { useSiteData } from '../../context/SiteDataContext.jsx';
import { useStudentAuth } from '../../context/StudentAuthContext.jsx';
import { formatNumber } from '../../lib/format.js';
import Select from './Select.jsx';

const EMPTY = { fullName: '', phone: '', departmentText: '', courseSlug: '', message: '', discountCode: '' };

// اعتبارسنجی آن لایه‌ای کد تخفیف: اول بررسی می‌شه که آیا معتبره یا نه؛
// اگر معتبر بود، درخواست با `discountCode` ارسال می‌شود و backend استفاده‌اش را دوباره اعتبارسنجی می‌کند.
async function checkDiscountCode(code, courseId) {
  if (!code.trim()) return null;
  try {
    await checkDiscount(code.trim(), courseId);
    return 'ok';
  } catch (err) {
    if (err.message && /کد تخفیف معتبر نیست/.test(err.message)) return 'invalid';
    throw err;
  }
}

export default function LeadForm({ courseSlug = '', courseTitle = '', compact = false }) {
  const { departments, courses } = useSiteData();
  const { token } = useStudentAuth();
  const [form, setForm] = useState({ ...EMPTY, courseSlug });
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const [busy, setBusy] = useState(false);
  const [discountState, setDiscountState] = useState({ checked: null, code: '' });

  // دوره انتخاب‌شده: از پراپ (صفحه دوره) یا انتخاب کاربر در فرم
  const activeCourseSlug = courseSlug || form.courseSlug;
  const selectedCourse = courses.find((c) => c.slug === activeCourseSlug) || null;

  // دوره‌های قابل انتخاب: بعد از انتخاب دپارتمان فقط دوره‌های همان دپارتمان، وگرنه همه دوره‌ها
  const department = departments.find((d) => d.title === form.departmentText) || null;
  const courseOptions = (department ? courses.filter((c) => c.departmentSlug === department.slug) : courses).map(
    (c) => ({ value: c.slug, label: c.title }),
  );

  // با انتخاب دپارتمان، اگر دوره انتخابی مال آن دپارتمان نیست اولین دوره همان دپارتمان پیش‌فرض می‌شود
  useEffect(() => {
    if (courseSlug) return;
    if (!form.departmentText || !department) return;
    const deptCourses = courses.filter((c) => c.departmentSlug === department.slug);
    setForm((prev) =>
      deptCourses.some((c) => c.slug === prev.courseSlug)
        ? prev
        : { ...prev, courseSlug: deptCourses[0]?.slug || '' },
    );
  }, [form.departmentText, department, courseSlug, courses]);

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setStatus({ type: 'idle', message: '' });
  };

  useEffect(() => {
    let cancelled = false;
    const code = form.discountCode.trim();
    if (!code) {
      setDiscountState({ checked: null, code: '' });
      return;
    }
    setBusy(true);
    checkDiscountCode(code, selectedCourse?.id)
      .then((result) => {
        if (cancelled) return;
        if (result === 'ok') {
          setDiscountState({ checked: 'ok', code });
          setStatus({ type: 'success', message: 'کد تخفیف معتبر است ✓' });
        } else {
          setDiscountState({ checked: 'invalid', code });
          setStatus({ type: 'error', message: 'کد تخفیف معتبر نیست یا منقضی شده است.' });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [form.discountCode, selectedCourse?.id]);

  async function onSubmit(event) {
    event.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) {
      setStatus({ type: 'error', message: 'لطفاً نام و شماره تماس را وارد کنید.' });
      return;
    }
    if (discountState.checked === 'invalid') {
      setStatus({ type: 'error', message: 'کد تخفیف نامعتبر، درخواست را ثبت نمی‌کند.' });
      return;
    }
    if (discountState.checked === 'ok') {
      // کد تخفیف معتبر بود؛ backend دوباره اعتبارسنجی می‌کند و از لیست معتبرها خارج می‌شود
    }

    setBusy(true);
    setStatus({ type: 'idle', message: '' });
    try {
      const data = await submitLead({ ...form, courseSlug: activeCourseSlug }, token);
      setStatus({
        type: 'success',
        message:
          data.message +
          (data.discountPercent ? ` (کد تخفیف ${formatNumber(data.discountPercent)}٪ اعمال شد)` : ''),
      });
      setForm({ ...EMPTY, courseSlug });
    } catch (error) {
      setStatus({ type: 'error', message: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={`lead-form ${compact ? 'lead-form-compact' : ''}`} onSubmit={onSubmit} noValidate>
      {courseTitle ? (
        <div className="lead-course">
          <span>درخواست مشاوره برای</span>
          <strong>{courseTitle}</strong>
        </div>
      ) : null}

      <div className="lead-grid">
        <label className="field">
          <span>نام و نام خانوادگی *</span>
          <input value={form.fullName} onChange={set('fullName')} placeholder="مثلاً سارا احمدی" required />
        </label>
        <label className="field">
          <span>شماره تماس *</span>
          <input
            value={form.phone}
            onChange={set('phone')}
            placeholder="۰۹۱۲۳۴۵۶۷۸۹"
            inputMode="tel"
            dir="ltr"
            required
          />
        </label>
        <div className="field">
          <span>دپارتمان مورد نظر</span>
          <Select
            value={form.departmentText}
            onChange={(value) => setForm((prev) => ({ ...prev, departmentText: value }))}
            placeholder="انتخاب کنید (اختیاری)"
            options={departments.map((department) => ({ value: department.title, label: department.title }))}
          />
        </div>
        {!courseSlug ? (
          <div className="field">
            <span>دوره مورد نظر</span>
            <Select
              value={form.courseSlug}
              onChange={(value) => setForm((prev) => ({ ...prev, courseSlug: value }))}
              placeholder="انتخاب کنید (اختیاری)"
              options={courseOptions}
            />
          </div>
        ) : null}
        <label className="field">
          <span>کد تخفیف</span>
          <input
            value={form.discountCode}
            onChange={set('discountCode')}
            placeholder="اختیاری (مثلاً NAGHSH10)"
            dir="ltr"
          />
        </label>
      </div>

      <label className="field">
        <span>توضیحات یا پرسش شما</span>
        <textarea
          rows={compact ? 2 : 3}
          value={form.message}
          onChange={set('message')}
          placeholder="مثلاً: درباره شرایط اقساط و زمان شروع دوره سؤال دارم…"
        />
      </label>

      {status.type !== 'idle' ? <div className={`form-message ${status.type}`}>{status.message}</div> : null}

      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy ? 'در حال ارسال…' : 'ارسال درخواست مشاوره'}
      </button>
      <p className="lead-note">کارشناسان آموزشگاه در ساعات کاری با شما تماس می‌گیرند.</p>
    </form>
  );
}
