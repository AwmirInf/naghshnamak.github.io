import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.jsx';

const LINKS = [
  { to: '/', label: 'خانه', end: true },
  { to: '/departments', label: 'دپارتمان‌ها' },
  { to: '/courses', label: 'دوره‌ها' },
  { to: '/workshops', label: 'ورکشاپ‌ها' },
  { to: '/contact', label: 'تماس و مشاوره' },
];

export default function Header() {
  const { isDark, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef(null);
  const location = useLocation();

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
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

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

  return (
    <header ref={headerRef} className={`site-header ${scrolled ? 'scrolled' : ''} ${open ? 'menu-open' : ''}`}>
      <div className="header-inner container">
        <Link to="/" className="brand" aria-label="صفحه اصلی آموزشگاه نقش و نمک">
          <span className="brand-mark">نقش</span>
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
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="theme-btn"
            onClick={toggle}
            aria-label={isDark ? 'حالت روشن' : 'حالت شب'}
            title={isDark ? 'حالت روشن' : 'حالت شب'}
          >
            {isDark ? '☀️' : '🌙'}
          </button>
          <Link to="/contact" className="btn btn-primary btn-sm header-cta">
            مشاوره رایگان
          </Link>
          <button
            type="button"
            className="menu-btn"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label="منو"
          >
            {open ? '✕' : '☰'}
          </button>
        </div>
      </div>

      <div className="mobile-nav">
        {LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) => `mobile-link ${isActive ? 'active' : ''}`}
          >
            {link.label}
          </NavLink>
        ))}
        <Link to="/contact" className="btn btn-primary mobile-cta">
          مشاوره و ثبت‌نام رایگان
        </Link>
      </div>
    </header>
  );
}
