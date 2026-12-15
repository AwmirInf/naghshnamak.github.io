import { useEffect, useState } from 'react';
import { apiDelete, apiGet, apiPatch, apiPost } from '../api.js';
import { formatDateShort, formatNumber, toDateTimeLocal } from '../format.js';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import Select from '../components/Select.jsx';
import Toggle from '../components/Toggle.jsx';

const empty = {
  code: '',
  title: '',
  percent: 10,
  courseId: '',
  maxUses: '',
  startsAt: '',
  expiresAt: '',
  isActive: true,
};

export default function DiscountsPage() {
  const [discounts, setDiscounts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const [discountData, courseData] = await Promise.all([apiGet('/discounts'), apiGet('/courses')]);
      setDiscounts(discountData.discounts);
      setCourses(courseData.courses);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const set = (key) => (event) => {
    const target = event.target;
    const value = target.type === 'checkbox' ? target.checked : target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  function openCreate() {
    setForm(empty);
    setFormError('');
    setModal({ mode: 'create' });
  }

  function openEdit(discount) {
    setForm({
      code: discount.code,
      title: discount.title || '',
      percent: discount.percent,
      courseId: discount.courseId ? String(discount.courseId) : '',
      maxUses: discount.maxUses ? String(discount.maxUses) : '',
      startsAt: toDateTimeLocal(discount.startsAt),
      expiresAt: toDateTimeLocal(discount.expiresAt),
      isActive: discount.isActive,
    });
    setFormError('');
    setModal({ mode: 'edit', id: discount.id });
  }

  async function save() {
    if (!form.code.trim()) {
      setFormError('کد تخفیف را وارد کنید');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const body = {
        code: form.code.trim().toUpperCase(),
        title: form.title,
        percent: Number(form.percent || 0),
        courseId: form.courseId ? Number(form.courseId) : null,
        maxUses: form.maxUses ? Number(form.maxUses) : null,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        isActive: form.isActive,
      };
      if (modal.mode === 'create') await apiPost('/discounts', body);
      else await apiPatch(`/discounts/${modal.id}`, body);
      setModal(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(discount) {
    if (!window.confirm(`کد تخفیف «${discount.code}» حذف شود؟`)) return;
    try {
      await apiDelete(`/discounts/${discount.id}`);
      await load();
    } catch (err) {
      window.alert(err.message);
    }
  }

  function isExpired(discount) {
    return discount.expiresAt && new Date(discount.expiresAt) < new Date();
  }

  return (
    <div className="stack">
      <div className="toolbar">
        <div className="toolbar-filters">
          <span className="muted">کدهای تخفیف برای ثبت‌نام‌های سایت</span>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Icon name="plus" size={18} />
          کد تخفیف جدید
        </button>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      <div className="panel">
        {loading ? (
          <div className="skeleton-block">در حال بارگذاری…</div>
        ) : discounts.length === 0 ? (
          <div className="empty-state">
            <Icon name="tag" size={34} />
            <p>هنوز کد تخفیفی ساخته نشده است.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>کد</th>
                  <th>عنوان</th>
                  <th>درصد</th>
                  <th>دوره</th>
                  <th>استفاده</th>
                  <th>انقضا</th>
                  <th>وضعیت</th>
                  <th className="col-actions">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {discounts.map((discount) => (
                  <tr key={discount.id}>
                    <td>
                      <code className="code-chip">{discount.code}</code>
                    </td>
                    <td>{discount.title || '—'}</td>
                    <td>
                      <span className="badge badge-gold">{discount.percent}٪</span>
                    </td>
                    <td>{discount.course?.title || 'همه دوره‌ها'}</td>
                    <td>
                      {formatNumber(discount.usedCount)}
                      {discount.maxUses ? ` / ${formatNumber(discount.maxUses)}` : ''}
                    </td>
                    <td className="muted">{discount.expiresAt ? formatDateShort(discount.expiresAt) : 'بدون انقضا'}</td>
                    <td>
                      {!discount.isActive ? (
                        <span className="badge badge-muted">غیرفعال</span>
                      ) : isExpired(discount) ? (
                        <span className="badge badge-rejected">منقضی</span>
                      ) : (
                        <span className="badge badge-enrolled">فعال</span>
                      )}
                    </td>
                    <td className="col-actions">
                      <button type="button" className="icon-btn" onClick={() => openEdit(discount)} title="ویرایش">
                        <Icon name="edit" size={18} />
                      </button>
                      <button type="button" className="icon-btn icon-btn-danger" onClick={() => remove(discount)} title="حذف">
                        <Icon name="trash" size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'create' ? 'کد تخفیف جدید' : 'ویرایش کد تخفیف'}
        footer={
          <>
            {formError ? <div className="form-error footer-error">{formError}</div> : null}
            <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>
              انصراف
            </button>
            <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? 'در حال ذخیره…' : 'ذخیره'}
            </button>
          </>
        }
      >
        <div className="form-stack">
          <div className="form-grid-2">
            <label className="field">
              <span>کد *</span>
              <input value={form.code} onChange={set('code')} dir="ltr" placeholder="NOWRUZ25" />
            </label>
            <label className="field">
              <span>عنوان</span>
              <input value={form.title} onChange={set('title')} placeholder="تخفیف نوروزی" />
            </label>
            <label className="field">
              <span>درصد تخفیف *</span>
              <input type="number" min="1" max="100" value={form.percent} onChange={set('percent')} />
            </label>
            <div className="field">
              <span>مخصوص دوره</span>
              <Select
                value={form.courseId}
                onChange={(value) => setForm((prev) => ({ ...prev, courseId: value }))}
                options={[
                  { value: '', label: 'همه دوره‌ها' },
                  ...courses.map((course) => ({ value: String(course.id), label: course.title })),
                ]}
              />
            </div>
            <label className="field">
              <span>حداکثر تعداد استفاده</span>
              <input type="number" min="1" value={form.maxUses} onChange={set('maxUses')} placeholder="بدون محدودیت" />
            </label>
            <label className="field">
              <span>شروع</span>
              <input type="datetime-local" value={form.startsAt} onChange={set('startsAt')} dir="ltr" />
            </label>
            <label className="field">
              <span>انقضا</span>
              <input type="datetime-local" value={form.expiresAt} onChange={set('expiresAt')} dir="ltr" />
            </label>
          </div>
          <Toggle checked={form.isActive} onChange={set('isActive')} label="کد فعال است" />
        </div>
      </Modal>
    </div>
  );
}
