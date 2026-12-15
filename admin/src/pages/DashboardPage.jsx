import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api.js';
import { formatDate, formatNumber, formatToman } from '../format.js';
import StatusBadge from '../components/StatusBadge.jsx';
import Icon from '../components/Icon.jsx';

function StatCard({ label, value, hint, icon, tone = '' }) {
  return (
    <div className={`stat-card ${tone}`}>
      <div className="stat-icon">
        <Icon name={icon} size={22} />
      </div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        {hint ? <small>{hint}</small> : null}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet('/dashboard')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <div className="skeleton-block">در حال بارگذاری…</div>;

  const { counts, leadsByStatus, recentLeads, topCourses } = data;
  const statusTotal = Object.values(leadsByStatus).reduce((sum, value) => sum + value, 0) || 1;

  return (
    <div className="stack">
      <div className="stats-grid">
        <StatCard label="دوره‌های فعال" value={formatNumber(counts.courses)} icon="book" />
        <StatCard label="ورکشاپ‌ها" value={formatNumber(counts.workshops)} icon="layers" />
        <StatCard label="درخواست‌های مشاوره" value={formatNumber(counts.leadsTotal)} icon="inbox" />
        <StatCard label="در انتظار بررسی" value={formatNumber(leadsByStatus.NEW)} icon="inbox" tone="tone-gold" />
        <StatCard label="کدهای تخفیف فعال" value={formatNumber(counts.activeDiscounts)} icon="tag" />
        <StatCard label="کارکنان پنل" value={formatNumber(counts.users)} icon="users" />
        <StatCard
          label="درآمد ثبت‌نام‌های قطعی"
          value={counts.potentialRevenue ? formatToman(counts.potentialRevenue) : '۰ تومان'}
          icon="tag"
          tone="tone-green"
        />
      </div>

      <div className="grid-2">
        <section className="panel">
          <header className="panel-header">
            <h2>وضعیت درخواست‌ها</h2>
            <Link to="/leads" className="link-more">
              مشاهده همه <Icon name="chevron" size={15} />
            </Link>
          </header>
          <div className="status-list">
            {[
              ['NEW', 'جدید', 'bar-new'],
              ['CONTACTED', 'پیگیری شده', 'bar-contacted'],
              ['ENROLLED', 'ثبت‌نام شده', 'bar-enrolled'],
              ['REJECTED', 'رد شده', 'bar-rejected'],
            ].map(([key, label, barClass]) => (
              <div className="status-row" key={key}>
                <div className="status-row-head">
                  <span>{label}</span>
                  <strong>{formatNumber(leadsByStatus[key])}</strong>
                </div>
                <div className="bar-track">
                  <div
                    className={`bar-fill ${barClass}`}
                    style={{ width: `${Math.round((leadsByStatus[key] / statusTotal) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <header className="panel-header">
            <h2>پرخواست‌ترین دوره‌ها</h2>
          </header>
          {topCourses.length === 0 ? (
            <p className="muted">هنوز درخواستی ثبت نشده است.</p>
          ) : (
            <ul className="rank-list">
              {topCourses.map((course, index) => (
                <li key={course.id}>
                  <span className="rank-number">{formatNumber(index + 1)}</span>
                  <span className="rank-title">{course.title}</span>
                  <span className="rank-value">{formatNumber(course.leads)} درخواست</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <header className="panel-header">
          <h2>آخرین درخواست‌ها</h2>
          <Link to="/leads" className="link-more">
            همه درخواست‌ها <Icon name="chevron" size={15} />
          </Link>
        </header>
        {recentLeads.length === 0 ? (
          <p className="muted">هنوز درخواستی ثبت نشده است.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>نام</th>
                  <th>شماره تماس</th>
                  <th>دوره</th>
                  <th>وضعیت</th>
                  <th>تاریخ</th>
                </tr>
              </thead>
              <tbody>
                {recentLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td>{lead.fullName}</td>
                    <td dir="ltr">{lead.phone}</td>
                    <td>{lead.course?.title || lead.departmentText || '—'}</td>
                    <td>
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="muted">{formatDate(lead.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
