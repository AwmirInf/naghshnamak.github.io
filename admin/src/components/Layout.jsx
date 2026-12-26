import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useTheme } from '../theme.jsx';
import Icon from './Icon.jsx';
import squareLogoUrl from '../assets/logo-square.png';

const NAV_ITEMS = [
  { to: '/', label: 'داشبورد', icon: 'dashboard', end: true },
  { to: '/courses', label: 'دوره‌ها', icon: 'book' },
  { to: '/workshops', label: 'ورکشاپ‌ها', icon: 'layers' },
  { to: '/departments', label: 'دپارتمان‌ها', icon: 'layers' },
  { to: '/leads', label: 'درخواست‌ها', icon: 'inbox' },
  { to: '/discounts', label: 'تخفیف‌ها', icon: 'tag' },
  { to: '/users', label: 'کاربران', icon: 'users', adminOnly: true },
  { to: '/settings', label: 'تنظیمات', icon: 'settings' },
  { to: '/account', label: 'حساب من', icon: 'key' },
];

const TITLES = {
  '/': { title: 'داشبورد', subtitle: 'نمای کلی آموزشگاه نقش و نمک' },
  '/courses': { title: 'دوره‌ها', subtitle: 'مدیریت دوره‌ها، قیمت‌ها و تخفیف‌ها' },
  '/workshops': { title: 'ورکشاپ‌ها', subtitle: 'مدیریت ورکشاپ‌های تخصصی' },
  '/departments': { title: 'دپارتمان‌ها', subtitle: 'پوشاک، صنایع غذایی و صنایع دستی' },
  '/leads': { title: 'درخواست‌ها', subtitle: 'درخواست‌های مشاوره و پیش‌ثبت‌نام' },
  '/discounts': { title: 'تخفیف‌ها', subtitle: 'کدهای تخفیف و محدودیت‌های آن‌ها' },
  '/users': { title: 'کاربران', subtitle: 'مدیریت دسترسی کارکنان پنل' },
  '/settings': { title: 'تنظیمات', subtitle: 'اطلاعات سایت و راه‌های ارتباطی' },
  '/account': { title: 'حساب من', subtitle: 'تغییر رمز عبور' },
};

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const { isDark, toggle } = useTheme();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const meta = TITLES[location.pathname] || { title: 'پنل مدیریت', subtitle: '' };
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <img className="brand-mark brand-logo" src={squareLogoUrl} alt="لوگوی آموزشگاه نقش و نمک" width={56} height={56} />
          <div>
            <strong>آموزشگاه نقش و نمک</strong>
            <span>پنل مدیریت</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar">{user?.name?.slice(0, 1) || 'م'}</div>
            <div>
              <strong>{user?.name}</strong>
              <span>{user?.role === 'ADMIN' ? 'مدیر' : 'کارمند'}</span>
            </div>
          </div>
          <button type="button" className="btn-ghost-light" onClick={logout}>
            <Icon name="logout" size={18} />
            خروج از حساب
          </button>
        </div>
      </aside>

      {menuOpen ? <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} /> : null}

      <div className="main-area">
        <header className="topbar">
          <button type="button" className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label="منو">
            <Icon name="menu" />
          </button>
          <div className="topbar-title">
            <h1>{meta.title}</h1>
            <p>{meta.subtitle}</p>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="icon-btn theme-toggle-btn"
              onClick={toggle}
              aria-label={isDark ? 'حالت روشن' : 'حالت شب'}
              title={isDark ? 'حالت روشن' : 'حالت شب'}
            >
              {isDark ? '☀️' : '🌙'}
            </button>
            <a className="btn btn-ghost" href="http://localhost:3000" target="_blank" rel="noreferrer">
              مشاهده سایت
            </a>
          </div>
        </header>

        <main className="page-content">
          <div className="page-transition" key={location.pathname}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
