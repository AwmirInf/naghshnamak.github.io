import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useTheme } from '../theme.jsx';
import logoUrl from '../assets/logo.png';
import squareLogoUrl from '../assets/logo-square.png';

export default function LoginPage() {
  const { user, login } = useAuth();
  const { isDark, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <button
        type="button"
        className="auth-theme-toggle"
        onClick={toggle}
        aria-label={isDark ? 'حالت روشن' : 'حالت شب'}
        title={isDark ? 'حالت روشن' : 'حالت شب'}
      >
        {isDark ? '☀️' : '🌙'}
      </button>
      <div className="auth-card">
        <div className="auth-brand">
          <img className="brand-mark brand-mark-lg brand-logo" src={isDark ? squareLogoUrl : logoUrl} alt="لوگوی آموزشگاه نقش و نمک" />
          <h1>پنل مدیریت آموزشگاه نقش و نمک</h1>
          <p>برای ادامه، با حساب کارکنان وارد شوید</p>
        </div>

        <form onSubmit={onSubmit} className="auth-form">
          <label className="field">
            <span>ایمیل</span>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@naghshnamak.ir"
              required
              autoComplete="username"
            />
          </label>
          <label className="field">
            <span>رمز عبور</span>
            <input
              type="password"
              dir="ltr"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </label>

          {error ? <div className="form-error">{error}</div> : null}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'در حال ورود…' : 'ورود به پنل'}
          </button>
        </form>

        <p className="auth-footer">آموزشگاه نقش و نمک — نقشی بر تن، نمکی بر جان</p>
      </div>
    </div>
  );
}
