import { Link } from 'react-router-dom';
import { imageUrl } from '../../lib/api.js';
import { formatNumber } from '../../lib/format.js';
import PriceTag from './PriceTag.jsx';
import Reveal from './Reveal.jsx';

export default function CourseCard({ course, departmentTitle, delay = 0 }) {
  const to = `/course/${course.slug}`;

  return (
    <Reveal as="article" className="course-card" delay={delay}>
      <Link to={to} className="course-media" aria-label={course.title}>
        {course.image ? (
          <img src={imageUrl(course.image)} alt={course.title} loading="lazy" decoding="async" />
        ) : (
          <span className="media-fallback">نقش و نمک</span>
        )}
        <span className="media-shade" />
        <span className={`chip ${course.type === 'WORKSHOP' ? 'chip-workshop' : 'chip-course'}`}>
          {course.type === 'WORKSHOP' ? 'ورکشاپ' : 'دوره'}
        </span>
        {course.discountPercent > 0 ? (
          <span className="chip chip-discount">{formatNumber(course.discountPercent)}٪ تخفیف</span>
        ) : null}
      </Link>

      <div className="course-body">
        {departmentTitle ? <span className="course-dept">{departmentTitle}</span> : null}
        <h3>
          <Link to={to}>{course.title}</Link>
        </h3>
        {course.summary ? <p>{course.summary}</p> : null}

        <div className="course-meta">
          <span className="course-meta-row">
            {course.durationText ? <>⏳ {course.durationText}</> : null}
            {course.durationText && course.scheduleText ? ' • ' : null}
            {course.scheduleText ? <>🗓 {course.scheduleText}</> : null}
          </span>
          <span className="course-meta-row">
            {course.capacity ? <>👥 ظرفیت {formatNumber(course.capacity)} نفر</> : null}
          </span>
        </div>

        <div className="course-foot">
          <PriceTag
            price={course.price}
            discountPercent={course.discountPercent}
            finalPrice={course.finalPrice}
            size="sm"
          />
          <Link to={to} className="btn btn-outline btn-sm">
            جزئیات دوره ←
          </Link>
        </div>
      </div>
    </Reveal>
  );
}
