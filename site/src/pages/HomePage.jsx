import { Link } from 'react-router-dom';
import { Award, Building2, Hammer, Percent, Scissors, TrendingUp } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { imageUrl } from '../lib/api.js';
import { formatNumber } from '../lib/format.js';
import Reveal from '../components/ui/Reveal.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import DepartmentCard from '../components/ui/DepartmentCard.jsx';
import CourseCard from '../components/ui/CourseCard.jsx';
import LeadForm from '../components/forms/LeadForm.jsx';

const FEATURES = [
  { Icon: Scissors, title: 'استادان متخصص', text: 'آموزش توسط مدرسان باتجربه صنعت و هنر با رویکرد کاربردی.' },
  { Icon: Hammer, title: 'کارگاه عملی', text: 'تمرین واقعی روی پروژه و متریال، در فضای کارگاهی آموزشگاه.' },
  { Icon: Award, title: 'مدرک معتبر', text: 'آمادگی و معرفی برای آزمونهای فنی و حرفه‌ای و ارائه مدرک.' },
  { Icon: TrendingUp, title: 'مسیر بازار کار', text: 'پشتیبانی هنرجویان، شخصی‌دوزی و آمادگی ورود به کسب‌وکار.' },
];

function SkeletonGrid({ count = 3 }) {
  return (
    <div className="grid-3">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="skeleton-card" />
      ))}
    </div>
  );
}

export default function HomePage() {
  const { settings, departments, courses, workshops, loading, error, reload } = useSiteData();

  const departmentCount = (slug) =>
    courses.filter((course) => course.departmentSlug === slug).length +
    workshops.filter((workshop) => workshop.departmentSlug === slug).length;

  const featured = [...courses]
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
    .slice(0, 6);
  const topWorkshops = workshops.slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="hero-badge">مرکز تخصصی مهارت‌های هنری و کاربردی</span>
            <h1>
              آموزشگاه فنی و حرفه‌ای
              <span className="text-gradient"> نقش و نمک</span>
            </h1>
            <p className="hero-slogan">« نقشی بر تن، نمکی بر جان »</p>
            <p className="hero-text">
              {settings.site_description ||
                'آموزش تخصصی و کاربردی در سه دپارتمان پوشاک، صنایع غذایی و صنایع دستی همراه با کارگاه عملی، پشتیبانی هنرجویان و مسیر ورود به بازار کار.'}
            </p>
            <div className="hero-actions">
              <Link to="/courses" className="btn btn-primary">
                مشاهده دوره‌ها
              </Link>
              <Link to="/contact" className="btn btn-ghost">
                مشاوره رایگان
              </Link>
            </div>
            <div className="hero-pills">
              <span>مدرک فنی و حرفه‌ای</span>
              <span>پرداخت اقساطی</span>
              <span>کارگاه عملی</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-frame">
              <img src={imageUrl('atelier.jpg')} alt="کارگاه آموزشگاه نقش و نمک" fetchPriority="high" decoding="async" />
            </div>
            <Link to="/departments" className="float-card float-card-top" aria-label="مشاهده دپارتمان‌های آموزشی">
              <span className="float-icon">
                <Building2 size={18} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <div>
                <strong>۳ دپارتمان تخصصی</strong>
                <small>پوشاک، صنایع غذایی، صنایع دستی</small>
              </div>
            </Link>
            <Link to="/discounts" className="float-card float-card-bottom" aria-label="مشاهده دوره‌های دارای تخفیف ویژه">
              <span className="float-icon">
                <Percent size={18} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <div>
                <strong>تخفیف‌های ویژه</strong>
                <small>قیمت‌های به‌روز از پنل مدیریت</small>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <section className="stats-strip">
        <div className="container stats-grid">
          <div className="stat">
            <strong>{formatNumber(departments.length || 3)}+</strong>
            <span>دپارتمان آموزشی</span>
          </div>
          <div className="stat">
            <strong>{formatNumber(courses.length)}</strong>
            <span>دوره تخصصی</span>
          </div>
          <div className="stat">
            <strong>{formatNumber(workshops.length)}</strong>
            <span>ورکشاپ عملی</span>
          </div>
          <div className="stat">
            <strong>۱۰۰٪</strong>
            <span>پشتیبانی هنرجویان</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionTitle
            eyebrow="مسیر یادگیری"
            title="دپارتمان‌های آموزشی"
            subtitle="سه دپارتمان تخصصی با دوره‌ها و ورکشاپ‌های متنوع؛ روی هر دپارتمان کلیک کنید."
          />

          {error ? (
            <div className="notice notice-error">
              {error}
              <button type="button" className="btn btn-outline btn-sm" onClick={reload}>
                تلاش دوباره
              </button>
            </div>
          ) : null}

          {loading ? (
            <SkeletonGrid />
          ) : (
            <div className="grid-3">
              {departments.map((department, index) => (
                <DepartmentCard
                  key={department.id}
                  department={department}
                  count={departmentCount(department.slug)}
                  delay={index * 80}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section-soft">
        <div className="container">
          <SectionTitle
            eyebrow="دوره‌های آموزشی"
            title="دوره‌های منتخب"
            subtitle="از نازک‌دوزی و شلواردوزی تا فینگرفود و گلدوزی سه‌بعدی؛ با شرایط اقساطی."
          />
          {loading ? (
            <SkeletonGrid count={6} />
          ) : (
            <div className="grid-3">
              {featured.map((course, index) => (
                <CourseCard key={course.id} course={course} delay={(index % 3) * 80} />
              ))}
            </div>
          )}
          <div className="section-action">
            <Link to="/courses" className="btn btn-ghost">
              مشاهده همه دوره‌ها ←
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionTitle
            eyebrow="کوتاه و کاربردی"
            title="ورکشاپ‌های تخصصی"
            subtitle="یادگیری متمرکز در چند روز؛ مناسب کسانی که وقت محدود دارند."
          />
          {loading ? (
            <SkeletonGrid />
          ) : topWorkshops.length ? (
            <div className="grid-3">
              {topWorkshops.map((workshop, index) => (
                <CourseCard key={workshop.id} course={workshop} delay={index * 80} />
              ))}
            </div>
          ) : (
            <div className="notice">ورکشاپ فعالی ثبت نشده است.</div>
          )}
          <div className="section-action">
            <Link to="/workshops" className="btn btn-ghost">
              همه ورکشاپ‌ها ←
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-soft">
        <div className="container">
          <SectionTitle eyebrow="چرا نقش و نمک؟" title="تجربه‌ای متفاوت از یادگیری" subtitle="از اولین جلسه تا ورود به بازار، همراه شما هستیم." />
          <div className="feature-grid">
            {FEATURES.map((feature, index) => {
              const Icon = feature.Icon;
              return (
                <Reveal key={feature.title} className="feature-card" delay={index * 70}>
                  <span className="feature-icon">
                    <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" id="consult">
        <div className="container cta-grid">
          <Reveal className="cta-copy">
            <span className="eyebrow">قدم اول را بردارید</span>
            <h2>مشاوره و پیش‌ثبت‌نام رایگان</h2>
            <p>
              برای دریافت اطلاعات تکمیلی، شرایط اقساط و رزرو صندلی، فرم را تکمیل کنید؛ کارشناسان آموزشگاه با شما
              تماس می‌گیرند.
            </p>
            <ul className="check-list">
              <li>مشاوره تخصصی انتخاب دوره</li>
              <li>اطلاع از تخفیف‌ها و شرایط اقساط</li>
              <li>بدون هیچ تعهدی برای ثبت‌نام</li>
            </ul>
          </Reveal>
          <Reveal className="cta-form-card" delay={120}>
            <LeadForm compact />
          </Reveal>
        </div>
      </section>
    </>
  );
}
