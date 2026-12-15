import { useEffect, useState } from 'react';
import { apiDelete, apiGet, apiPatch, apiPost, imageUrl } from '../api.js';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import Toggle from '../components/Toggle.jsx';

const empty = { title: '', slug: '', description: '', image: '', sortOrder: 0, isActive: true };

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const data = await apiGet('/departments');
      setDepartments(data.departments);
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

  function openEdit(department) {
    setForm({
      title: department.title,
      slug: department.slug,
      description: department.description || '',
      image: department.image || '',
      sortOrder: department.sortOrder,
      isActive: department.isActive,
    });
    setFormError('');
    setModal({ mode: 'edit', id: department.id });
  }

  async function save() {
    if (!form.title.trim()) {
      setFormError('عنوان دپارتمان را وارد کنید');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const body = { ...form, sortOrder: Number(form.sortOrder || 0) };
      if (modal.mode === 'create') await apiPost('/departments', body);
      else await apiPatch(`/departments/${modal.id}`, body);
      setModal(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(department) {
    if (!window.confirm(`دپارتمان «${department.title}» حذف شود؟`)) return;
    try {
      await apiDelete(`/departments/${department.id}`);
      await load();
    } catch (err) {
      window.alert(err.message);
    }
  }

  return (
    <div className="stack">
      <div className="toolbar">
        <div className="toolbar-filters">
          <span className="muted">دپارتمان‌های آموزشی سایت</span>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Icon name="plus" size={18} />
          دپارتمان جدید
        </button>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      <div className="panel">
        {loading ? (
          <div className="skeleton-block">در حال بارگذاری…</div>
        ) : departments.length === 0 ? (
          <div className="empty-state">
            <Icon name="layers" size={34} />
            <p>هنوز دپارتمانی ثبت نشده است.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>عنوان</th>
                  <th>نامک</th>
                  <th>تعداد دوره</th>
                  <th>ترتیب</th>
                  <th>وضعیت</th>
                  <th className="col-actions">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((department) => (
                  <tr key={department.id}>
                    <td>
                      <div className="cell-title">
                        {department.image ? <img className="thumb" src={imageUrl(department.image)} alt="" /> : null}
                        <strong>{department.title}</strong>
                      </div>
                    </td>
                    <td dir="ltr" className="muted">
                      {department.slug}
                    </td>
                    <td>{department._count?.courses ?? 0}</td>
                    <td>{department.sortOrder}</td>
                    <td>
                      <span className={`badge ${department.isActive ? 'badge-enrolled' : 'badge-muted'}`}>
                        {department.isActive ? 'فعال' : 'غیرفعال'}
                      </span>
                    </td>
                    <td className="col-actions">
                      <button type="button" className="icon-btn" onClick={() => openEdit(department)} title="ویرایش">
                        <Icon name="edit" size={18} />
                      </button>
                      <button type="button" className="icon-btn icon-btn-danger" onClick={() => remove(department)} title="حذف">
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
        title={modal?.mode === 'create' ? 'دپارتمان جدید' : 'ویرایش دپارتمان'}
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
              <span>عنوان *</span>
              <input value={form.title} onChange={set('title')} />
            </label>
            <label className="field">
              <span>نامک (slug)</span>
              <input value={form.slug} onChange={set('slug')} dir="ltr" placeholder="خالی بگذارید تا خودکار ساخته شود" />
            </label>
            <label className="field">
              <span>ترتیب نمایش</span>
              <input type="number" min="0" value={form.sortOrder} onChange={set('sortOrder')} />
            </label>
            <label className="field">
              <span>تصویر</span>
              <input value={form.image} onChange={set('image')} dir="ltr" placeholder="نام فایل مثلاً pooshak.jpg" />
            </label>
          </div>
          <label className="field">
            <span>توضیحات</span>
            <textarea rows="3" value={form.description} onChange={set('description')} />
          </label>
          <Toggle checked={form.isActive} onChange={set('isActive')} label="فعال و قابل نمایش در سایت" />
        </div>
      </Modal>
    </div>
  );
}
