import { useState } from 'react';
import { submitLead } from '../api.js';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { formatNumber } from '../format.js';
import Select from './Select.jsx';

const EMPTY = { fullName: '', phone: '', departmentText: '', message: '', discountCode: '' };

export default function LeadForm({ courseSlug = '', courseTitle = '', compact = false }) {
  const { departments } = useSiteData();
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
  };

  async function onSubmit(event) {
    event.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) {
      setStatus({ type: 'error', message: 'لطفاً نام و شماره تماس را وارد کنید.' });
      return;
    }

    setBusy(true);
    setStatus({ type: 'idle', message: '' });
    try {
      const data = await submitLead({ ...form, courseSlug });
      setStatus({
        type: 'success',
        message:
          data.message +
          (data.discountPercent ? ` (کد تخفیف ${formatNumber(data.discountPercent)}٪ اعمال شد)` : ''),
      });
      setForm(EMPTY);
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
        <label className="field">
          <span>کد تخفیف</span>
          <input value={form.discountCode} onChange={set('discountCode')} placeholder="اختیاری" dir="ltr" />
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
