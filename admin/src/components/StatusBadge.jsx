export const LEAD_STATUS = {
  NEW: { label: 'جدید', className: 'badge-new' },
  CONTACTED: { label: 'پیگیری شده', className: 'badge-contacted' },
  ENROLLED: { label: 'ثبت‌نام شده', className: 'badge-enrolled' },
  REJECTED: { label: 'رد شده', className: 'badge-rejected' },
};

export default function StatusBadge({ status }) {
  const item = LEAD_STATUS[status] || { label: status, className: '' };
  return <span className={`badge ${item.className}`}>{item.label}</span>;
}
