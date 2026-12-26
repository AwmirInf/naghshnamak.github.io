import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';

export default function Layout() {
  const location = useLocation();
  // صفحات ورود/ثبت‌نام متمرکز و بدون اسکرول‌اند؛ فوتر آن‌ها را پایین نمی‌اندازد
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  return (
    <div className="site-shell">
      <Header />
      <main className="site-main">
        {/* key روی مسیر: با هر جابه‌جایی، انیمیشن ورود نرم صفحه اجرا می‌شود */}
        <div className="page-transition" key={location.pathname}>
          <Outlet />
        </div>
      </main>
      {!isAuthPage && <Footer />}
    </div>
  );
}
