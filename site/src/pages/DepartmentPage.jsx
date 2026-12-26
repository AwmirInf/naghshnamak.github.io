import { Link, useParams } from 'react-router-dom';
import { imageUrl } from '../lib/api.js';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { departmentDetails } from '../data/content.js';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import CourseCard from '../components/ui/CourseCard.jsx';
import NotFoundPage from './NotFoundPage.jsx';

export default function DepartmentPage() {
  const { slug } = useParams();
  const { departments, courses, workshops, loading } = useSiteData();
  const department = departments.find((item) => item.slug === slug);
  const details = departmentDetails[slug];

  if (loading) {
    return (
      <div className="container section">
        <div className="skeleton-card skeleton-tall" />
      </div>
    );
  }

  if (!department) {
    return <NotFoundPage title="دپارتمان پیدا نشد" message="ممکن است این دپارتمان حذف یا غیرفعال شده باشد." />;
  }

  const departmentCourses = courses.filter((course) => course.departmentSlug === slug);
  const departmentWorkshops = workshops.filter((workshop) => workshop.departmentSlug === slug);

  return (
    <>
      <section className="department-hero">
        <div className="container department-hero-grid">
          <div className="department-hero-copy">
            <span className="eyebrow">دپارتمان آموزشی</span>
            <h1>{department.title}</h1>
            {department.description ? <p>{department.description}</p> : null}
            {details?.highlights?.length ? (
              <div className="hero-pills">
                {details.highlights.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            ) : null}
            <div className="hero-actions">
              <Link to="/contact" className="btn btn-primary">
                مشاوره و ثبت‌نام
              </Link>
              <Link to="/courses" className="btn btn-ghost">
                همه دوره‌ها
              </Link>
            </div>
          </div>
          <div className="department-hero-media">
            {department.image ? (
              <img src={imageUrl(department.image)} alt={department.title} fetchPriority="high" decoding="async" />
            ) : (
              <div className="media-fallback">نقش و نمک</div>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionTitle
            eyebrow="دوره‌های تخصصی"
            title={`دوره‌های ${department.title}`}
            subtitle="برای مشاهده سرفصل‌ها و شرایط، روی هر دوره کلیک کنید."
          />
          {departmentCourses.length ? (
            <div className="grid-3">
              {departmentCourses.map((course, index) => (
                <CourseCard key={course.id} course={course} delay={(index % 3) * 70} />
              ))}
            </div>
          ) : (
            <div className="notice">هنوز دوره‌ای برای این دپارتمان ثبت نشده است.</div>
          )}
        </div>
      </section>

      {departmentWorkshops.length ? (
        <section className="section section-soft">
          <div className="container">
            <SectionTitle eyebrow="کوتاه و کاربردی" title="ورکشاپ‌های این دپارتمان" />
            <div className="grid-3">
              {departmentWorkshops.map((workshop, index) => (
                <CourseCard key={workshop.id} course={workshop} delay={(index % 3) * 70} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
