
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStudentAuth } from '../../context/StudentAuthContext.jsx';
import { Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const { student, loading, login } = useStudentAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const from =
    location.state?.from ||
    new URLSearchParams(location.search).get('from') ||
    '/profile';

  if (loading) {
    return <div className="auth-page">در حال بارگذاری...</div>;
  }

  if (student) {
    return <Navigate to={from} replace />;
  }

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
  };

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      await login(form.phone, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'ورود انجام نشد. دوباره تلاش کنید.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">

      <div
        className="auth-visual"
        style={{ backgroundImage: 'url("/site-images/atelier.jpg")' }}
      >
        <div className="auth-visual-content">
          <span className="eyebrow">آموزشگاه نقش و نمک</span>
          <h1>ورود به حساب کاربری</h1>
          <p>
            با شماره موبایل و رمز عبور وارد شوید تا درخواست‌ها و دوره‌هایتان را ببینید.
          </p>
        </div>
      </div>

      <div className="auth-card">

        <div className="auth-card-logo">
          <h2>نقش و نمک</h2>
          <p>خوش آمدید</p>
        </div>

        <form className="auth-form" onSubmit={onSubmit} noValidate>

          {error && (
            <div className="form-message error" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="phone">شماره موبایل</label>
            <input
              id="phone"
              type="tel"
              value={form.phone}
              onChange={set('phone')}
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              inputMode="tel"
              dir="ltr"
              autoComplete="tel"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">رمز عبور</label>

            <div className="password-input-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={set('password')}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={busy}
          >
            {busy ? 'در حال ورود...' : 'ورود به حساب'}
          </button>

          <p className="auth-switch">
            حساب ندارید؟
            <Link to="/register"> ثبت‌نام کنید</Link>
          </p>

        </form>
      </div>
    </section>
  );
}
