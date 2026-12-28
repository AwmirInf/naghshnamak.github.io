import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { fetchCourse, imageUrl } from '../lib/api.js';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { courseDetails } from '../data/content.js';
import { formatNumber } from '../lib/format.js';
import PriceTag from '../components/ui/PriceTag.jsx';
import LeadForm from '../components/forms/LeadForm.jsx';
import CourseCard from '../components/ui/CourseCard.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import NotFoundPage from './NotFoundPage.jsx';

export default function CoursePage() {
  const { slug } = useParams();
  const { courses, workshops } = useSiteData();
  const [state, setState] = useState({ loading: true, error: null, course: null });
  const [openGroups, setOpenGroups] = useState(() => new Set());

  const toggleGroup = (index) =>
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, error: null, course: null });
    setOpenGroups(new Set());
    fetchCourse(slug)
      .then((data) => {
        if (!cancelled) setState({ loading: false, error: null, course: data.course });
      })
      .catch((error) => {
        if (!cancelled) setState({ loading: false, error: error.message, course: null });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (state.loading) {
    return (
      <div className="container section">
        <div className="skeleton-card skeleton-tall" />
      </div>
    );
  }

  if (state.error || !state.course) {
    return <NotFoundPage title="دوره پیدا نشد" message={state.error || 'این دوره وجود ندارد یا غیرفعال شده است.'} />;
  }

  const course = state.course;
  const apiCurriculum = Array.isArray(course.curriculum) ? course.curriculum : [];
  const fallback = courseDetails[slug];
  const groups = apiCurriculum.length ? apiCurriculum : fallback?.groups || [];
  const curriculumNote = apiCurriculum.length ? '' : fallback?.note || '';
  const curriculumBadge = apiCurriculum.length ? '' : fallback?.badge || '';
  const related = [...courses, ...workshops]
    .filter((item) => item.slug !== course.slug && (!course.departmentSlug || item.departmentSlug === course.departmentSlug))
    .slice(0, 3);

  const allOpen = groups.length > 0 && openGroups.size === groups.length;

  const toggleAllGroups = () => {
    setOpenGroups(allOpen ? new Set() : new Set(groups.map((_, index) => index)));
  };

  return (
    <>
      <section className="course-hero">
        <div className="container">
          <nav className="breadcrumbs" aria-label="مسیر صفحه">
            <Link to="/">خانه</Link>
            <span aria-hidden="true">/</span>
            <Link to={course.type === 'WORKSHOP' ? '/workshops' : '/courses'}>
              {course.type === 'WORKSHOP' ? 'ورکشاپ‌ها' : 'دوره‌ها'}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="current">{course.title}</span>
          </nav>

          <div className="course-hero-grid">
            <div className="course-hero-media">
              {course.image ? (
                <img src={imageUrl(course.image)} alt={course.title} fetchPriority="high" decoding="async" />
              ) : (
                <div className="media-fallback">نقش و نمک</div>
              )}
            </div>

            <div className="course-hero-copy">
              <div className="chip-row-static">
                {course.department ? (
                  <Link to={`/department/${course.department.slug}`} className="chip chip-course">
                    {course.department.title}
                  </Link>
                ) : null}
                <span className="chip chip-muted">{course.type === 'WORKSHOP' ? 'ورکشاپ' : 'دوره آموزشی'}</span>
                {course.capacity ? (
                  <span className="chip chip-muted">ظرفیت {formatNumber(course.capacity)} نفر</span>
                ) : null}
              </div>

              <h1>{course.title}</h1>
              {course.summary ? <p className="course-lead">{course.summary}</p> : null}

              <div className="meta-list">
                {course.durationText ? (
                  <div>
                    <span>مدت دوره</span>
                    <strong>{course.durationText}</strong>
                  </div>
                ) : null}
                {course.scheduleText ? (
                  <div>
                    <span>زمان‌بندی</span>
                    <strong>{course.scheduleText}</strong>
                  </div>
                ) : null}
                {course.capacity ? (
                  <div>
                    <span>ظرفیت</span>
                    <strong>{formatNumber(course.capacity)} نفر</strong>
                  </div>
                ) : null}
              </div>

              <div className="course-price-card">
                <PriceTag
                  price={course.price}
                  discountPercent={course.discountPercent}
                  finalPrice={course.finalPrice}
                  size="lg"
                />
                <div className="course-price-actions">
                  <a href="#course-consult" className="btn btn-primary">
                    ثبت‌نام و مشاوره
                  </a>
                  {course.discounts?.length ? (
                    <p className="discount-codes">
                      کد تخفیف فعال:{' '}
                      {course.discounts.map((discount) => (
                        <code key={discount.code}>{discount.code}</code>
                      ))}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container course-detail-grid">
          <div className="course-detail-main">
            {course.description ? (
              <article className="prose-card">
                <h2>معرفی دوره</h2>
                <p>{course.description}</p>
              </article>
            ) : null}

            {groups.length ? (
              <article className="prose-card">
                <div className="curriculum-head">
                  <h2>سرفصل‌ها و جزئیات</h2>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={toggleAllGroups}>
                    {allOpen ? 'بستن همه' : 'باز کردن همه'}
                  </button>
                </div>
                <div className="curriculum">
                  {groups.map((group, index) => {
                    const isOpen = openGroups.has(index);
                    return (
                      <div className={`curriculum-group ${isOpen ? 'open' : ''}`} key={`${group.title}-${index}`}>
                        <button
                          type="button"
                          className="curriculum-toggle"
                          onClick={() => toggleGroup(index)}
                          aria-expanded={isOpen}
                        >
                          <span className="curriculum-heading">
                            <span className="curriculum-index">{formatNumber(index + 1)}</span>
                            {group.title}
                          </span>
                          <span className="curriculum-chevron" aria-hidden="true">
                            <ChevronDown size={17} strokeWidth={1.8} />
                          </span>
                        </button>
                        <div className="curriculum-body">
                          <div className="curriculum-body-inner">
                            {group.text ? <p>{group.text}</p> : null}
                            {group.items?.length ? (
                              <ul>
                                {group.items.map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {curriculumNote ? <p className="curriculum-note">{curriculumNote}</p> : null}
                {curriculumBadge ? <span className="chip chip-gold">{curriculumBadge}</span> : null}
              </article>
            ) : null}
          </div>

          <aside className="course-detail-aside" id="course-consult">
            <div className="aside-card">
              <h3>مشاوره و ثبت‌نام</h3>
              <p className="muted">فرم را تکمیل کنید تا کارشناسان آموزشگاه با شما تماس بگیرند.</p>
              <LeadForm courseSlug={course.slug} courseTitle={course.title} compact />
            </div>
          </aside>
        </div>
      </section>

      {related.length ? (
        <section className="section section-soft">
          <div className="container">
            <SectionTitle eyebrow="پیشنهاد ما" title="دوره‌های مرتبط" />
            <div className="grid-3">
              {related.map((item, index) => (
                <CourseCard key={item.id} course={item} delay={index * 70} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
