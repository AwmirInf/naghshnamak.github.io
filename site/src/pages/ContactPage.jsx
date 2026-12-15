import { useSiteData } from '../context/SiteDataContext.jsx';
import PageHero from '../components/PageHero.jsx';
import LeadForm from '../components/LeadForm.jsx';
import Reveal from '../components/Reveal.jsx';

export default function ContactPage() {
  const { settings } = useSiteData();

  const contactItems = [
    settings.phone && {
      icon: '☎',
      label: 'تلفن',
      value: settings.phone,
      href: `tel:${settings.phone.replace(/\s/g, '')}`,
    },
    settings.email && { icon: '✉', label: 'ایمیل', value: settings.email, href: `mailto:${settings.email}` },
    settings.address && { icon: '⌖', label: 'آدرس', value: settings.address },
    settings.work_hours && { icon: '⏰', label: 'ساعات کاری', value: settings.work_hours },
  ].filter(Boolean);

  const socials = [
    settings.instagram && {
      label: 'اینستاگرام',
      href: settings.instagram.startsWith('http')
        ? settings.instagram
        : `https://instagram.com/${settings.instagram.replace(/^@/, '')}`,
    },
    settings.telegram && {
      label: 'تلگرام',
      href: settings.telegram.startsWith('http') ? settings.telegram : `https://t.me/${settings.telegram.replace(/^@/, '')}`,
    },
    settings.whatsapp && { label: 'واتساپ', href: `https://wa.me/${settings.whatsapp.replace(/\D/g, '')}` },
  ].filter(Boolean);

  return (
    <>
      <PageHero
        eyebrow="در خدمت شما"
        title="تماس و مشاوره"
        subtitle="سؤال دارید؟ فرم را تکمیل کنید یا از راه‌های ارتباطی زیر با ما در تماس باشید."
      />

      <section className="section">
        <div className="container contact-grid">
          <div className="contact-info">
            {contactItems.length ? (
              <div className="contact-cards">
                {contactItems.map((item) => (
                  <div className="contact-card" key={item.label}>
                    <span className="contact-icon">{item.icon}</span>
                    <div>
                      <span>{item.label}</span>
                      {item.href ? (
                        <a href={item.href} dir={item.label === 'تلفن' || item.label === 'ایمیل' ? 'ltr' : undefined}>
                          {item.value}
                        </a>
                      ) : (
                        <strong>{item.value}</strong>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="notice">
                اطلاعات تماس هنوز از پنل مدیریت تکمیل نشده است؛ می‌توانید از فرم کنار مشاوره بگیرید.
              </div>
            )}

            {socials.length ? (
              <div className="contact-socials">
                <h3>شبکه‌های اجتماعی</h3>
                <div className="social-row">
                  {socials.map((item) => (
                    <a key={item.label} href={item.href} target="_blank" rel="noreferrer" className="social-btn">
                      {item.label}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="contact-note">
              <h3>چرا مشاوره بگیریم؟</h3>
              <ul className="check-list">
                <li>انتخاب درست دوره متناسب با سطح و هدف شما</li>
                <li>اطلاع از تخفیف‌ها و شرایط پرداخت اقساطی</li>
                <li>پاسخ به سؤال‌ها پیش از ثبت‌نام</li>
              </ul>
            </div>
          </div>

          <Reveal className="contact-form-card">
            <h2>فرم مشاوره و پیش‌ثبت‌نام</h2>
            <p className="muted">در ساعات کاری با شما تماس می‌گیریم.</p>
            <LeadForm />
          </Reveal>
        </div>
      </section>
    </>
  );
}
