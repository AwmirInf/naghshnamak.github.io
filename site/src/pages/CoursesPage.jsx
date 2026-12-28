import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import CourseCard from '../components/ui/CourseCard.jsx';

export default function CoursesPage({ type = 'COURSE' }) {
  const { courses, workshops, departments, loading, error, reload } = useSiteData();
  const isWorkshop = type === 'WORKSHOP';
  const list = isWorkshop ? workshops : courses;

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');

  const filtered = useMemo(() => {
    const query = search.trim();
    return list.filter((course) => {
      const matchesDepartment = !department || course.departmentSlug === department;
      const matchesQuery =
        !query ||
        course.title.includes(query) ||
        (course.summary || '').includes(query) ||
        (course.durationText || '').includes(query);
      return matchesDepartment && matchesQuery;
    });
  }, [list, search, department]);

  const departmentTitle = (slug) => departments.find((item) => item.slug === slug)?.title;

  return (
    <>
      <PageHero
        eyebrow={isWorkshop ? 'کوتاه و متمرکز' : 'مسیر یادگیری'}
        title={isWorkshop ? 'ورکشاپ‌های تخصصی' : 'دوره‌های آموزشی'}
        subtitle={
          isWorkshop
            ? 'آموزش فشرده و عملی در چند روز؛ مناسب کسانی که وقت محدود دارند.'
            : 'از مقدماتی تا پیشرفته در سه دپارتمان پوشاک، صنایع غذایی و صنایع دستی.'
        }
      />

      <section className="section">
        <div className="container">
          <div className="toolbar">
            <div className="search-field">
              <Search size={18} strokeWidth={1.7} aria-hidden="true" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={isWorkshop ? 'جستجوی ورکشاپ…' : 'جستجوی دوره…'}
                aria-label="جستجو"
              />
            </div>
            <div className="chip-row">
              <button
                type="button"
                className={`chip-btn ${department === '' ? 'active' : ''}`}
                onClick={() => setDepartment('')}
              >
                همه
              </button>
              {departments.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip-btn ${department === item.slug ? 'active' : ''}`}
                  onClick={() => setDepartment(item.slug)}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <div className="notice notice-error">
              {error}
              <button type="button" className="btn btn-outline btn-sm" onClick={reload}>
                تلاش دوباره
              </button>
            </div>
          ) : null}

          {loading ? (
            <div className="grid-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="skeleton-card" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <Search size={24} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <h3>موردی پیدا نشد</h3>
              <p>فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید.</p>
            </div>
          ) : (
            <div className="grid-3">
              {filtered.map((course, index) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  departmentTitle={departmentTitle(course.departmentSlug)}
                  delay={(index % 3) * 70}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
