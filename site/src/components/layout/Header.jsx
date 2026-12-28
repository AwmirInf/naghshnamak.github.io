import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  CircleUserRound,
  House,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Moon,
  Phone,
  Sun,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useStudentAuth } from '../../context/StudentAuthContext.jsx';
import logoUrl from '../../assets/logo.png';
import squareLogoUrl from '../../assets/logo-square.png';

const LINKS = [
  { to: '/', label: 'خانه', icon: House, end: true },
  { to: '/departments', label: 'دپارتمان‌ها', icon: Building2 },
  { to: '/courses', label: 'دوره‌ها', icon: BookOpen },
  { to: '/workshops', label: 'ورکشاپ‌ها', icon: Wrench },
  { to: '/contact', label: 'تماس و مشاوره', icon: Phone },
];

export default function Header() {
  const { isDark, toggle } = useTheme();
  const { student, loading: authLoading, logout } = useStudentAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!headerRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  async function onLogout() {
    setOpen(false);
    await logout();
    navigate('/');
  }

  const authLinkClass = ({ isActive }) => `header-auth-link ${isActive ? 'active' : ''}`;

  return (
    <header ref={headerRef} className={`site-header ${scrolled ? 'scrolled' : ''} ${open ? 'menu-open' : ''}`}>
      <div className="header-inner container">
        <Link to="/" className="brand" aria-label="صفحه اصلی آموزشگاه نقش و نمک">
          <img
            className="header-logo"
            src={isDark ? squareLogoUrl : logoUrl}
            alt="لوگوی نقش و نمک"
            width={52}
            height={52}
          />
          <span className="brand-text">
            <strong>نقش و نمک</strong>
            <small>آموزشگاه فنی و حرفه‌ای</small>
          </span>
        </Link>

        <nav className="main-nav" aria-label="منوی اصلی">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <link.icon size={16} strokeWidth={2} aria-hidden="true" />
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* همه کنار هم: تغییر تم + ورود/ثبت‌نام (یا پروفایل/خروج) + مشاوره رایگان + منوی موبایل */}
        <div className="header-actions">
          <button
            type="button"
            className="theme-btn"
            onClick={toggle}
            aria-label={isDark ? 'حالت روشن' : 'حالت شب'}
            title={isDark ? 'حالت روشن' : 'حالت شب'}
          >
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>

          {/* موقتاً غیرفعال شد (فقط فرانت): ورود و ثبت‌نام نمایش داده نشود
          {!authLoading && !student ? (
            <>
              <NavLink to="/login" className={authLinkClass}>
                <LogIn size={16} strokeWidth={2} aria-hidden="true" />
                ورود
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) => `header-auth-link header-auth-link--register ${isActive ? 'active' : ''}`}
              >
                <UserPlus size={16} strokeWidth={2} aria-hidden="true" />
                ثبت‌نام
              </NavLink>
            </>
          ) : null}
          */}

          {!authLoading && student ? (
            <>
              <NavLink to="/profile" className={authLinkClass}>
                <CircleUserRound size={16} strokeWidth={2} aria-hidden="true" />
                پروفایل من
              </NavLink>
              <button type="button" className="header-logout-btn" onClick={onLogout}>
                <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                خروج
              </button>
            </>
          ) : null}

          <Link to="/contact" className="btn btn-primary btn-sm header-cta">
            <Mail size={15} strokeWidth={2} aria-hidden="true" />
            مشاوره رایگان
          </Link>

          <button
            type="button"
            className="menu-btn"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'بستن منو' : 'باز کردن منو'}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="mobile-nav" id="mobile-nav">
        {LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) => `mobile-link ${isActive ? 'active' : ''}`}
          >
            <link.icon size={18} strokeWidth={2} aria-hidden="true" />
            {link.label}
          </NavLink>
        ))}

        {/* موقتاً غیرفعال شد (فقط فرانت): ورود و ثبت‌نام موبایل نمایش داده نشود
        {!authLoading && !student ? (
          <div className="mobile-auth-row">
            <NavLink to="/login" className="mobile-auth-link">
              <LogIn size={16} strokeWidth={2} aria-hidden="true" />
              ورود
            </NavLink>
            <Link to="/register" className="mobile-auth-link mobile-auth-link--register">
              <UserPlus size={16} strokeWidth={2} aria-hidden="true" />
              ثبت‌نام
            </Link>
          </div>
        ) : null}
        */}

        {!authLoading && student ? (
          <div className="mobile-auth-row">
            <NavLink to="/profile" className="mobile-auth-link">
              <CircleUserRound size={16} strokeWidth={2} aria-hidden="true" />
              پروفایل من
            </NavLink>
            <button type="button" className="mobile-auth-link mobile-logout-btn" onClick={onLogout}>
              <LogOut size={16} strokeWidth={2} aria-hidden="true" />
              خروج
            </button>
          </div>
        ) : null}

        <Link to="/contact" className="btn btn-primary mobile-cta">
          <Mail size={16} strokeWidth={2} aria-hidden="true" />
          مشاوره رایگان
        </Link>
      </div>
    </header>
  );
}
