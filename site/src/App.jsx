import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import DepartmentsPage from './pages/DepartmentsPage.jsx';
import DepartmentPage from './pages/DepartmentPage.jsx';
import CoursesPage from './pages/CoursesPage.jsx';
import CoursePage from './pages/CoursePage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="departments" element={<DepartmentsPage />} />
        <Route path="department/:slug" element={<DepartmentPage />} />
        <Route path="courses" element={<CoursesPage />} />
        <Route path="workshops" element={<CoursesPage type="WORKSHOP" />} />
        <Route path="course/:slug" element={<CoursePage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
