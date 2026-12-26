import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStudentAuth } from '../../context/StudentAuthContext.jsx';
import { changeStudentPassword, updateStudentProfile } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';

const STATUS_LABELS = {
  NEW: 'جدید',
  CONTACTED: 'در حال پیگیری',
  ENROLLED: 'ثبت‌نام قطعی',
  REJECTED: 'لغوشده',
};

export default function ProfilePage() {
  const { student, token, loading, logout, refresh } = useStudentAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const [pwStatus, setPwStatus] = useState({ type: 'idle', message: '' });
  const [busy, setBusy] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  // بعد از لود کاربر (مثلاً رفرش صفحه) فیلدها را با اطلاعات واقعی پر کن
  useEffect(() => {
    if (student) {
      setFullName(student.fullName || '');
      setEmail(student.email || '');
    }
  }, [student]);

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <p className="muted">در حال بارگذاری پروفایل…</p>
        </div>
      </section>
    );
  }

  if (!student) {
    return (
      <section className="section">
        <div className="container">
          <p className="muted">برای دیدن پروفایل باید با حساب دانشجویی وارد شوید.</p>
          <p>
            <button className="btn btn-primary" onClick={() => navigate('/login')}>ورود به حساب</button>
          </p>
        </div>
      </section>
    );
  }

  const requests = Array.isArray(student.requests) ? student.requests : [];
  const enrolled = requests.filter((r) => r.status === 'ENROLLED');

  async function onSave() {
    setBusy(true);
    setStatus({ type: 'idle', message: '' });
    try {
      await updateStudentProfile(token, {
        fullName: fullName.trim(),
        email: email.trim() || undefined,
      });
      await refresh();
      setStatus({ type: 'success', message: 'پروفایل به‌روزرسانی شد ✓' });
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function onChangePassword(event) {
    event.preventDefault();
    setPwStatus({ type: 'idle', message: '' });
    if (passwords.newPassword.length < 6) {
      setPwStatus({ type: 'error', message: 'رمز جدید باید حداقل ۶ کاراکتر باشد.' });
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPwStatus({ type: 'error', message: 'رمز جدید و تکرار آن یکسان نیست.' });
      return;
    }
    setPwBusy(true);
    try {
      await changeStudentPassword(token, {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwStatus({ type: 'success', message: 'رمز عبور با موفقیت تغییر کرد ✓' });
    } catch (err) {
      setPwStatus({ type: 'error', message: err.message });
    } finally {
      setPwBusy(false);
    }
  }

  async function onLogout() {
    await logout();
    navigate('/');
  }

  const setPw = (key) => (event) =>
    setPasswords((prev) => ({ ...prev, [key]: event.target.value }));

  return (
    <section className="section">
      <div className="container">
        <h2 className="section-title">پروفایل من</h2>

        <div className="profile-card">
          <div className="profile-summary">
            <span className="profile-avatar" aria-hidden="true">{student.fullName?.charAt(0) || '👤'}</span>
            <div>
              <strong>{student.fullName}</strong>
              <p className="muted" dir="ltr">{student.phone}</p>
              <p className="muted">{student.email || 'ایمیل ثبت نشده'}</p>
            </div>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSave();
            }}
          >
            <div className="form-grid-2">
              <label className="field">
                <span>نام و نام خانوادگی</span>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </label>
              <label className="field">
                <span>ایمیل</span>
                <input value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" autoComplete="email" />
              </label>
            </div>

            <div className="profile-actions">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={onLogout}>
                خروج از حساب
              </button>
            </div>
            {status.type !== 'idle' ? <div className={`form-message ${status.type}`} role="alert">{status.message}</div> : null}
          </form>
        </div>

        <div className="profile-card">
          <h3 className="profile-card-title">تغییر رمز عبور</h3>
          <form onSubmit={onChangePassword}>
            <div className="form-grid-2">
              <label className="field">
                <span>رمز فعلی *</span>
                <input type="password" value={passwords.currentPassword} onChange={setPw('currentPassword')} autoComplete="current-password" required />
              </label>
              <label className="field">
                <span>رمز جدید *</span>
                <input type="password" value={passwords.newPassword} onChange={setPw('newPassword')} autoComplete="new-password" placeholder="حداقل ۶ کاراکتر" required />
              </label>
              <label className="field">
                <span>تکرار رمز جدید *</span>
                <input type="password" value={passwords.confirmPassword} onChange={setPw('confirmPassword')} autoComplete="new-password" required />
              </label>
            </div>
            {pwStatus.type !== 'idle' ? <div className={`form-message ${pwStatus.type}`} role="alert">{pwStatus.message}</div> : null}
            <div className="profile-actions">
              <button type="submit" className="btn btn-primary" disabled={pwBusy}>
                {pwBusy ? 'در حال تغییر…' : 'تغییر رمز عبور'}
              </button>
            </div>
          </form>
        </div>

        <h3 className="section-title">دوره‌های ثبت‌نام‌شده</h3>
        {enrolled.length ? (
          <ul className="profile-list">
            {enrolled.map((r) => (
              <li key={r.id}>
                {r.course ? <Link to={`/course/${r.course.slug}`}>{r.course.title}</Link> : <span>{r.departmentText || 'دپارتمان'}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">هنوز در هیچ دوره‌ای ثبت‌نام نکرده‌اید.</p>
        )}

        <h3 className="section-title">درخواست‌های شما ({requests.length})</h3>
        {requests.length ? (
          <ul className="profile-list">
            {requests.map((r) => (
              <li key={r.id}>
                <strong>{r.course?.title || r.departmentText || 'درخواست مشاوره'}</strong>
                <span className="muted">
                  {STATUS_LABELS[r.status] || r.status}
                  {r.createdAt ? ` — ${formatDate(r.createdAt)}` : ''}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">هیچ درخواستی ثبت نشده است.</p>
        )}
      </div>
    </section>
  );
}
