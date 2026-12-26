import { Link } from 'react-router-dom';
import { imageUrl } from '../../lib/api.js';
import { formatNumber } from '../../lib/format.js';
import Reveal from './Reveal.jsx';

export default function DepartmentCard({ department, count = 0, delay = 0 }) {
  const to = `/department/${department.slug}`;

  return (
    <Reveal as="article" className="department-card" delay={delay}>
      <Link to={to} className="department-media" aria-label={department.title}>
        {department.image ? (
          <img src={imageUrl(department.image)} alt={department.title} loading="lazy" decoding="async" />
        ) : (
          <span className="media-fallback">نقش و نمک</span>
        )}
        <span className="department-shade" />
        <span className="department-count">{formatNumber(count)} دوره و ورکشاپ</span>
        <span className="department-title">{department.title}</span>
      </Link>
      <div className="department-body">
        {department.description ? <p>{department.description}</p> : null}
        <Link to={to} className="text-link">
          مشاهده دپارتمان <span aria-hidden="true">←</span>
        </Link>
      </div>
    </Reveal>
  );
}
