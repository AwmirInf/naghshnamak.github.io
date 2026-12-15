import { Link } from 'react-router-dom';
import { imageUrl } from '../api.js';
import { formatNumber } from '../format.js';
import PriceTag from './PriceTag.jsx';
import Reveal from './Reveal.jsx';

export default function CourseCard({ course, departmentTitle, delay = 0 }) {
  const to = `/course/${course.slug}`;

  return (
    <Reveal as="article" className="course-card" delay={delay}>
      <Link to={to} className="course-media" aria-label={course.title}>
        {course.image ? (
          <img src={imageUrl(course.image)} alt={course.title} loading="lazy" />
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
          {course.durationText ? <span>⏳ {course.durationText}</span> : null}
          {course.scheduleText ? <span>🗓 {course.scheduleText}</span> : null}
          {course.capacity ? <span>👥 ظرفیت {formatNumber(course.capacity)} نفر</span> : null}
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
