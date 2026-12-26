import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useStudentAuth } from '../../context/StudentAuthContext.jsx';
import { Eye, EyeOff } from 'lucide-react';

export default function RegisterPage() {
  const { student, loading, register } = useStudentAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  if (loading) {
    return <div className="auth-page">در حال بارگذاری...</div>;
  }

  if (student) {
    return <Navigate to="/profile" replace />;
  }

  const set = (key) => (event) =>
    setForm((prev) => ({
      ...prev,
      [key]: event.target.value,
    }));

  async function onSubmit(event) {
    event.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('رمز عبور باید حداقل ۶ کاراکتر باشد.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('رمز عبور و تکرار آن یکسان نیست.');
      return;
    }

    setBusy(true);

    try {
      await register({
        fullName: form.fullName.trim(),
        phone: form.phone,
        email: form.email.trim() || undefined,
        password: form.password,
      });

      navigate('/profile', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <div
        className="auth-visual"
        style={{
          backgroundImage: 'url("/site-images/sewing-workshop.jpg")',
        }}
      >
        <div className="auth-visual-content">
          <span className="eyebrow">آموزشگاه نقش و نمک</span>
          <h1>ثبت‌نام</h1>
          <p>
            حساب بسازید تا درخواست‌های مشاوره و دوره‌های ثبت‌نام‌شده‌تان را
            در پروفایل ببینید و پیگیری کنید.
          </p>
        </div>
      </div>

      <div className="auth-card auth-card--wide">
        <div className="auth-card-logo">
          <h2>نقش و نمک</h2>
          <p>به جمع هنرجویان ما بپیوندید</p>
        </div>

        <form className="auth-form auth-form-grid" onSubmit={onSubmit} noValidate>
          {error && (
            <div className="form-message error auth-field-full" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="reg-fullName">نام و نام خانوادگی *</label>
            <input
              id="reg-fullName"
              type="text"
              value={form.fullName}
              onChange={set('fullName')}
              placeholder="مثلاً سارا احمدی"
              autoComplete="name"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="reg-phone">شماره موبایل *</label>
            <input
              id="reg-phone"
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

          <div className="field auth-field-full">
            <label htmlFor="reg-email">ایمیل (اختیاری)</label>
            <input
              id="reg-email"
              type="email"
              value={form.email}
              onChange={set('email')}
              placeholder="example@email.com"
              dir="ltr"
              autoComplete="email"
            />
          </div>

          <div className="field">
            <label htmlFor="reg-password">رمز عبور *</label>
            <div className="password-input-wrapper">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={set('password')}
                autoComplete="new-password"
                placeholder="حداقل ۶ کاراکتر"
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="reg-confirmPassword">تکرار رمز عبور *</label>
            <div className="password-input-wrapper">
              <input
                id="reg-confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={set('confirmPassword')}
                autoComplete="new-password"
                placeholder="رمز عبور را دوباره وارد کنید"
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() =>
                  setShowConfirmPassword((prev) => !prev)
                }
                aria-label={
                  showConfirmPassword
                    ? 'مخفی کردن رمز'
                    : 'نمایش رمز'
                }
              >
                {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary auth-field-full"
            disabled={busy}
          >
            {busy ? 'در حال ثبت‌نام…' : 'ساخت حساب'}
          </button>

          <p className="auth-switch auth-field-full">
            قبلاً ثبت‌نام کرده‌اید؟{' '}
            <Link to="/login">ورود</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
