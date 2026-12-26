import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';

// صفحات پنل تنبل لود می‌شن تا باندل اولیه (به‌خصوص صفحه ورود) کوچک و سریع باشه
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const CoursesPage = lazy(() => import('./pages/CoursesPage.jsx'));
const DepartmentsPage = lazy(() => import('./pages/DepartmentsPage.jsx'));
const LeadsPage = lazy(() => import('./pages/LeadsPage.jsx'));
const DiscountsPage = lazy(() => import('./pages/DiscountsPage.jsx'));
const UsersPage = lazy(() => import('./pages/UsersPage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));
const AccountPage = lazy(() => import('./pages/AccountPage.jsx'));

function Protected({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <div className="app-loading">در حال بارگذاری…</div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Suspense fallback={<div className="app-loading">در حال بارگذاری…</div>}>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="courses" element={<CoursesPage type="COURSE" />} />
        <Route path="workshops" element={<CoursesPage type="WORKSHOP" />} />
        <Route path="departments" element={<DepartmentsPage />} />
        <Route path="leads" element={<LeadsPage />} />
        <Route path="discounts" element={<DiscountsPage />} />
        <Route
          path="users"
          element={
            <Protected adminOnly>
              <UsersPage />
            </Protected>
          }
        />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </Suspense>
  );
}
