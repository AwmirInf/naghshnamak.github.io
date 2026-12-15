import { useEffect, useState } from 'react';
import { apiDelete, apiGet, apiPatch } from '../api.js';
import { formatDate, formatNumber } from '../format.js';
import { LEAD_STATUS } from '../components/StatusBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import Select from '../components/Select.jsx';
import { useAuth } from '../auth.jsx';

const TABS = [
  { value: '', label: 'همه' },
  { value: 'NEW', label: 'جدید' },
  { value: 'CONTACTED', label: 'پیگیری شده' },
  { value: 'ENROLLED', label: 'ثبت‌نام شده' },
  { value: 'REJECTED', label: 'رد شده' },
];

export default function LeadsPage() {
  const { isAdmin } = useAuth();
  const [leads, setLeads] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ status: 'NEW', adminNote: '', assignedToId: '' });
  const [saving, setSaving] = useState(false);
  const [detailError, setDetailError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const query = new URLSearchParams({ page: String(page), limit: '15' });
      if (status) query.set('status', status);
      if (search.trim()) query.set('q', search.trim());
      const data = await apiGet(`/leads?${query.toString()}`);
      setLeads(data.leads);
      setTotal(data.total);
      setPages(data.pages);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, search, page]);

  useEffect(() => {
    setPage(1);
  }, [status, search]);

  useEffect(() => {
    if (isAdmin) {
      apiGet('/users')
        .then((data) => setUsers(data.users))
        .catch(() => {});
    }
  }, [isAdmin]);

  async function openDetail(id) {
    setDetailId(id);
    setDetail(null);
    setDetailError('');
    try {
      const data = await apiGet(`/leads/${id}`);
      setDetail(data.lead);
      setForm({
        status: data.lead.status,
        adminNote: data.lead.adminNote || '',
        assignedToId: data.lead.assignedToId ? String(data.lead.assignedToId) : '',
      });
    } catch (err) {
      setDetailError(err.message);
    }
  }

  async function saveDetail() {
    setSaving(true);
    setDetailError('');
    try {
      await apiPatch(`/leads/${detailId}`, {
        status: form.status,
        adminNote: form.adminNote,
        assignedToId: form.assignedToId ? Number(form.assignedToId) : null,
      });
      setDetailId(null);
      await load();
    } catch (err) {
      setDetailError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(lead) {
    if (!window.confirm(`درخواست «${lead.fullName}» حذف شود؟`)) return;
    try {
      await apiDelete(`/leads/${lead.id}`);
      await load();
    } catch (err) {
      window.alert(err.message);
    }
  }

  return (
    <div className="stack">
      <div className="toolbar toolbar-wrap">
        <div className="tabs">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={`tab ${status === tab.value ? 'active' : ''}`}
              onClick={() => setStatus(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="search-box">
          <Icon name="search" size={18} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جستجوی نام، شماره یا متن…" />
        </div>
      </div>

      <div className="muted">مجموع درخواست‌ها: {formatNumber(total)}</div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      <div className="panel">
        {loading ? (
          <div className="skeleton-block">در حال بارگذاری…</div>
        ) : leads.length === 0 ? (
          <div className="empty-state">
            <Icon name="inbox" size={34} />
            <p>درخواستی با این فیلتر وجود ندارد.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>نام</th>
                  <th>شماره تماس</th>
                  <th>دوره / بخش</th>
                  <th>تخفیف</th>
                  <th>وضعیت</th>
                  <th>تاریخ</th>
                  <th className="col-actions">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td>{lead.fullName}</td>
                    <td dir="ltr">{lead.phone}</td>
                    <td>{lead.course?.title || lead.departmentText || '—'}</td>
                    <td>{lead.discount ? <span className="badge badge-gold">{lead.discount.code}</span> : <span className="muted">—</span>}</td>
                    <td>
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="muted">{formatDate(lead.createdAt)}</td>
                    <td className="col-actions">
                      <button type="button" className="icon-btn" onClick={() => openDetail(lead.id)} title="مشاهده و بررسی">
                        <Icon name="eye" size={18} />
                      </button>
                      <button type="button" className="icon-btn icon-btn-danger" onClick={() => remove(lead)} title="حذف">
                        <Icon name="trash" size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pages > 1 ? (
        <div className="pagination">
          <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            قبلی
          </button>
          <span>
            صفحه {formatNumber(page)} از {formatNumber(pages)}
          </span>
          <button type="button" className="btn btn-ghost" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            بعدی
          </button>
        </div>
      ) : null}

      <Modal
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title="بررسی درخواست"
        subtitle={detail ? `ثبت شده در ${formatDate(detail.createdAt)}` : 'در حال بارگذاری…'}
        footer={
          <>
            {detailError ? <div className="form-error footer-error">{detailError}</div> : null}
            <button type="button" className="btn btn-ghost" onClick={() => setDetailId(null)}>
              بستن
            </button>
            <button type="button" className="btn btn-primary" onClick={saveDetail} disabled={!detail || saving}>
              {saving ? 'در حال ذخیره…' : 'ذخیره تغییرات'}
            </button>
          </>
        }
      >
        {!detail ? (
          <div className="skeleton-block">در حال بارگذاری…</div>
        ) : (
          <div className="stack">
            <div className="detail-grid">
              <div>
                <span>نام</span>
                <strong>{detail.fullName}</strong>
              </div>
              <div>
                <span>شماره تماس</span>
                <strong dir="ltr">
                  <a href={`tel:${detail.phone}`}>{detail.phone}</a>
                </strong>
              </div>
              <div>
                <span>دوره</span>
                <strong>{detail.course?.title || '—'}</strong>
              </div>
              <div>
                <span>بخش درخواستی</span>
                <strong>{detail.departmentText || '—'}</strong>
              </div>
              <div>
                <span>کد تخفیف</span>
                <strong>{detail.discount ? `${detail.discount.code} (${detail.discount.percent}٪)` : '—'}</strong>
              </div>
              <div>
                <span>پیگیری توسط</span>
                <strong>{detail.assignedTo?.name || '—'}</strong>
              </div>
            </div>

            {detail.message ? (
              <div className="detail-message">
                <span>متن پیام</span>
                <p>{detail.message}</p>
              </div>
            ) : null}

            <div className="form-grid-2">
              <div className="field">
                <span>وضعیت</span>
                <Select
                  value={form.status}
                  onChange={(value) => setForm((prev) => ({ ...prev, status: value }))}
                  options={Object.entries(LEAD_STATUS).map(([value, item]) => ({ value, label: item.label }))}
                />
              </div>
              {isAdmin ? (
                <div className="field">
                  <span>ارجاع به</span>
                  <Select
                    value={form.assignedToId}
                    onChange={(value) => setForm((prev) => ({ ...prev, assignedToId: value }))}
                    options={[
                      { value: '', label: 'بدون ارجاع' },
                      ...users.map((user) => ({ value: String(user.id), label: user.name })),
                    ]}
                  />
                </div>
              ) : null}
            </div>

            <label className="field">
              <span>یادداشت مدیر</span>
              <textarea
                rows="3"
                value={form.adminNote}
                onChange={(event) => setForm((prev) => ({ ...prev, adminNote: event.target.value }))}
                placeholder="نتیجه تماس، توضیحات اقساط و…"
              />
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
