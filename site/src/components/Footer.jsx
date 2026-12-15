import { Link } from 'react-router-dom';
import { useSiteData } from '../context/SiteDataContext.jsx';

export default function Footer() {
  const { settings, departments } = useSiteData();
  const year = new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(new Date());

  const socials = [
    settings.instagram && {
      href: settings.instagram.startsWith('http') ? settings.instagram : `https://instagram.com/${settings.instagram.replace(/^@/, '')}`,
      label: 'اینستاگرام',
      icon: '◎',
    },
    settings.telegram && {
      href: settings.telegram.startsWith('http') ? settings.telegram : `https://t.me/${settings.telegram.replace(/^@/, '')}`,
      label: 'تلگرام',
      icon: '✈',
    },
    settings.whatsapp && { href: `https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`, label: 'واتساپ', icon: '✆' },
  ].filter(Boolean);

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand brand-light">
            <span className="brand-mark">نقش</span>
            <span className="brand-text">
              <strong>نقش و نمک</strong>
              <small>آموزشگاه فنی و حرفه‌ای</small>
            </span>
          </Link>
          <p>
            {settings.site_description ||
              'آموزش تخصصی و کاربردی در سه دپارتمان پوشاک، صنایع غذایی و صنایع دستی همراه با کارگاه عملی و پشتیبانی هنرجویان.'}
          </p>
          {socials.length ? (
            <div className="social-row">
              {socials.map((item) => (
                <a key={item.label} href={item.href} target="_blank" rel="noreferrer" className="social-btn" aria-label={item.label}>
                  <span>{item.icon}</span>
                  {item.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>

        <div className="footer-col">
          <h4>دسترسی سریع</h4>
          <Link to="/">صفحه اصلی</Link>
          <Link to="/courses">همه دوره‌ها</Link>
          <Link to="/workshops">ورکشاپ‌ها</Link>
          <Link to="/contact">تماس و مشاوره</Link>
        </div>

        <div className="footer-col">
          <h4>دپارتمان‌ها</h4>
          {departments.length ? (
            departments.map((department) => (
              <Link key={department.id} to={`/department/${department.slug}`}>
                {department.title}
              </Link>
            ))
          ) : (
            <span className="muted">در حال بارگذاری…</span>
          )}
        </div>

        <div className="footer-col">
          <h4>تماس با ما</h4>
          {settings.phone ? (
            <a href={`tel:${settings.phone.replace(/\s/g, '')}`} dir="ltr">
              {settings.phone}
            </a>
          ) : null}
          {settings.email ? (
            <a href={`mailto:${settings.email}`} dir="ltr">
              {settings.email}
            </a>
          ) : null}
          {settings.address ? <span>{settings.address}</span> : null}
          {settings.work_hours ? <span>{settings.work_hours}</span> : null}
          {!settings.phone && !settings.email && !settings.address && !settings.work_hours ? (
            <span className="muted">اطلاعات تماس از پنل مدیریت تکمیل می‌شود.</span>
          ) : null}
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© {year} — {settings.footer_text || 'تمامی حقوق برای آموزشگاه نقش و نمک محفوظ است.'}</span>
          <span className="footer-slogan">« نقشی بر تن، نمکی بر جان »</span>
        </div>
      </div>
    </footer>
  );
}
