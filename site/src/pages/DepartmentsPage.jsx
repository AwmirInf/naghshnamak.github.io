import { useSiteData } from '../context/SiteDataContext.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import DepartmentCard from '../components/ui/DepartmentCard.jsx';

export default function DepartmentsPage() {
  const { departments, courses, workshops, loading, error, reload } = useSiteData();

  const countOf = (slug) =>
    courses.filter((course) => course.departmentSlug === slug).length +
    workshops.filter((workshop) => workshop.departmentSlug === slug).length;

  return (
    <>
      <PageHero
        eyebrow="تخصص‌های آموزشگاه"
        title="دپارتمان‌های آموزشی"
        subtitle="پوشاک، صنایع غذایی و صنایع دستی؛ هر دپارتمان با دوره‌ها و ورکشاپ‌های اختصاصی خود."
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
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="skeleton-card" />
              ))}
            </div>
          ) : (
            <div className="grid-3">
              {departments.map((department, index) => (
                <DepartmentCard
                  key={department.id}
                  department={department}
                  count={countOf(department.slug)}
                  delay={index * 80}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
