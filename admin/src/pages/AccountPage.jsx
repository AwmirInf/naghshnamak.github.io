import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

export default function AccountPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = (key) => (event) => {
    setDone(false);
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
  };

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (form.newPassword !== form.confirm) {
      setError('رمز جدید و تکرار آن یکسان نیست');
      return;
    }
    setSaving(true);
    try {
      await api('/auth/password', {
        method: 'PATCH',
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      setDone(true);
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2>حساب کاربری</h2>
        </div>
        <div className="detail-grid">
          <div>
            <span>نام</span>
            <strong>{user?.name}</strong>
          </div>
          <div>
            <span>ایمیل</span>
            <strong dir="ltr">{user?.email}</strong>
          </div>
          <div>
            <span>نقش</span>
            <strong>{user?.role === 'ADMIN' ? 'مدیر' : 'کارمند'}</strong>
          </div>
        </div>
      </div>

      <form className="panel panel-pad" onSubmit={submit}>
        <div className="panel-header">
          <h2>تغییر رمز عبور</h2>
        </div>
        <div className="form-grid-2">
          <label className="field">
            <span>رمز فعلی</span>
            <input type="password" dir="ltr" value={form.currentPassword} onChange={set('currentPassword')} required />
          </label>
          <label className="field">
            <span>رمز جدید</span>
            <input type="password" dir="ltr" value={form.newPassword} onChange={set('newPassword')} minLength={8} required />
          </label>
          <label className="field">
            <span>تکرار رمز جدید</span>
            <input type="password" dir="ltr" value={form.confirm} onChange={set('confirm')} minLength={8} required />
          </label>
        </div>

        {error ? <div className="form-error" style={{ marginTop: 16 }}>{error}</div> : null}

        <div className="form-actions">
          {done ? <span className="saved-hint">رمز عبور تغییر کرد ✓</span> : null}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'در حال ذخیره…' : 'تغییر رمز'}
          </button>
        </div>
      </form>
    </div>
  );
}
