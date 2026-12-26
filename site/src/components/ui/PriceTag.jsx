import { formatNumber, formatPrice } from '../../lib/format.js';

export default function PriceTag({ price, discountPercent = 0, finalPrice, size = 'normal' }) {
  const base = Number(price) || 0;
  const percent = Math.min(Math.max(Number(discountPercent) || 0, 0), 100);
  const finalValue = Number(finalPrice) || Math.round(base - (base * percent) / 100);

  if (!base) {
    return (
      <div className={`price-box price-box-${size}`}>
        <span className="price-label">شهریه</span>
        <strong className="price-final">توافقی</strong>
        <span className="price-hint">جهت مشاوره با ما تماس بگیرید</span>
      </div>
    );
  }

  return (
    <div className={`price-box price-box-${size}`}>
      <span className="price-label">شهریه دوره</span>
      {percent > 0 ? (
        <span className="price-original">{formatPrice(base)}</span>
      ) : null}
      <strong className="price-final">{formatPrice(finalValue)}</strong>
      {percent > 0 ? (
        <span className="price-badge">{formatNumber(percent)}٪ تخفیف ویژه</span>
      ) : null}
    </div>
  );
}
