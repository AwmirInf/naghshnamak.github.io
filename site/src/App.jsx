import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import ProfilePage from './pages/auth/ProfilePage.jsx';
import { StudentAuthProvider } from './context/StudentAuthContext';

// صفحه اصلی eager می‌مونه (مسیر ورود کاربر)؛ بقیه صفحات تنبل لود می‌شن تا باندل اولیه کوچک‌تر باشه
const DepartmentsPage = lazy(() => import('./pages/DepartmentsPage.jsx'));
const DepartmentPage = lazy(() => import('./pages/DepartmentPage.jsx'));
const CoursesPage = lazy(() => import('./pages/CoursesPage.jsx'));
const DiscountsPage = lazy(() => import('./pages/DiscountsPage.jsx'));
const CoursePage = lazy(() => import('./pages/CoursePage.jsx'));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

export default function App() {
  return (
    <StudentAuthProvider>
      <Suspense
        fallback={
          <div className="container section">
            <p className="muted">در حال بارگذاری…</p>
          </div>
        }
      >
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="departments" element={<DepartmentsPage />} />
            <Route path="department/:slug" element={<DepartmentPage />} />
            <Route path="courses" element={<CoursesPage />} />
            <Route path="discounts" element={<DiscountsPage />} />
            <Route path="workshops" element={<CoursesPage type="WORKSHOP" />} />
            <Route path="course/:slug" element={<CoursePage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </StudentAuthProvider>
  );
}
