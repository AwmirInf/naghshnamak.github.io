import { Percent } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import CourseCard from '../components/ui/CourseCard.jsx';

export default function DiscountsPage() {
  const { courses, workshops, departments, loading, error, reload } = useSiteData();
  const discounted = [...courses, ...workshops].filter((course) => Number(course.discountPercent) > 0);
  const departmentTitle = (slug) => departments.find((item) => item.slug === slug)?.title;

  return (
    <>
      <PageHero
        eyebrow="فرصت محدود"
        title="تخفیف‌های ویژه"
        subtitle="دوره‌ها و ورکشاپ‌هایی که هم‌اکنون با تخفیف ویژه در دسترس‌اند."
      />

      <section className="section">
        <div className="container">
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
          ) : discounted.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <Percent size={28} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <h3>فعلاً تخفیف ویژه‌ای فعال نیست</h3>
              <p>به‌زودی دوره‌ها و ورکشاپ‌های دارای تخفیف در این بخش نمایش داده می‌شوند.</p>
            </div>
          ) : (
            <div className="grid-3">
              {discounted.map((course, index) => (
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
