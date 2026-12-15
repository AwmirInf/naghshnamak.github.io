import { Link } from 'react-router-dom';

export default function NotFoundPage({ title = 'صفحه پیدا نشد', message = 'آدرس وارد شده معتبر نیست یا این صفحه حذف شده است.' }) {
  return (
    <section className="section not-found">
      <div className="container">
        <span className="not-found-code">۴۰۴</span>
        <h1>{title}</h1>
        <p>{message}</p>
        <Link to="/" className="btn btn-primary">
          بازگشت به صفحه اصلی
        </Link>
      </div>
    </section>
  );
}
