import { useEffect, useState } from 'react';
import { apiDelete, apiGet, apiPatch, apiPost } from '../api.js';
import { formatDateShort } from '../format.js';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import Select from '../components/Select.jsx';
import Toggle from '../components/Toggle.jsx';
import { useAuth } from '../auth.jsx';

const empty = { name: '', email: '', phone: '', role: 'STAFF', isActive: true, password: '' };

export default function UsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const data = await apiGet('/users');
      setUsers(data.users);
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

  function openEdit(user) {
    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      role: user.role,
      isActive: user.isActive,
      password: '',
    });
    setFormError('');
    setModal({ mode: 'edit', id: user.id });
  }

  async function save() {
    setSaving(true);
    setFormError('');
    try {
      const body = { ...form, phone: form.phone || '' };
      if (modal.mode === 'create') {
        if (!body.password) throw new Error('برای کاربر جدید رمز عبور لازم است');
        await apiPost('/users', body);
      } else {
        if (!body.password) delete body.password;
        await apiPatch(`/users/${modal.id}`, body);
      }
      setModal(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(user) {
    if (!window.confirm(`کاربر «${user.name}» حذف شود؟`)) return;
    try {
      await apiDelete(`/users/${user.id}`);
      await load();
    } catch (err) {
      window.alert(err.message);
    }
  }

  return (
    <div className="stack">
      <div className="toolbar">
        <div className="toolbar-filters">
          <span className="muted">دسترسی کارکنان به پنل مدیریت</span>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Icon name="plus" size={18} />
          کاربر جدید
        </button>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      <div className="panel">
        {loading ? (
          <div className="skeleton-block">در حال بارگذاری…</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>نام</th>
                  <th>ایمیل</th>
                  <th>نقش</th>
                  <th>درخواست‌های ارجاعی</th>
                  <th>تاریخ ایجاد</th>
                  <th>وضعیت</th>
                  <th className="col-actions">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name}</strong>
                      {user.id === me?.id ? <span className="badge badge-gold">شما</span> : null}
                    </td>
                    <td dir="ltr">{user.email}</td>
                    <td>{user.role === 'ADMIN' ? 'مدیر' : 'کارمند'}</td>
                    <td>{user._count?.assignedLeads ?? 0}</td>
                    <td className="muted">{formatDateShort(user.createdAt)}</td>
                    <td>
                      <span className={`badge ${user.isActive ? 'badge-enrolled' : 'badge-muted'}`}>
                        {user.isActive ? 'فعال' : 'غیرفعال'}
                      </span>
                    </td>
                    <td className="col-actions">
                      <button type="button" className="icon-btn" onClick={() => openEdit(user)} title="ویرایش">
                        <Icon name="edit" size={18} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        onClick={() => remove(user)}
                        disabled={user.id === me?.id}
                        title="حذف"
                      >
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
        title={modal?.mode === 'create' ? 'کاربر جدید' : 'ویرایش کاربر'}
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
              <span>نام و نام خانوادگی *</span>
              <input value={form.name} onChange={set('name')} />
            </label>
            <label className="field">
              <span>ایمیل *</span>
              <input type="email" value={form.email} onChange={set('email')} dir="ltr" />
            </label>
            <label className="field">
              <span>شماره تماس</span>
              <input value={form.phone} onChange={set('phone')} dir="ltr" />
            </label>
            <div className="field">
              <span>نقش</span>
              <Select
                value={form.role}
                onChange={(value) => setForm((prev) => ({ ...prev, role: value }))}
                options={[
                  { value: 'STAFF', label: 'کارمند' },
                  { value: 'ADMIN', label: 'مدیر' },
                ]}
              />
            </div>
            <label className="field">
              <span>{modal?.mode === 'create' ? 'رمز عبور *' : 'رمز عبور جدید (اختیاری)'}</span>
              <input type="password" value={form.password} onChange={set('password')} dir="ltr" autoComplete="new-password" />
            </label>
          </div>
          <Toggle checked={form.isActive} onChange={set('isActive')} label="حساب فعال است" />
        </div>
      </Modal>
    </div>
  );
}
