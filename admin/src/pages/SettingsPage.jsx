import { useEffect, useState } from 'react';
import { apiGet, apiPut } from '../api.js';

const FIELDS = [
  { key: 'site_name', label: 'نام آموزشگاه', wide: true },
  { key: 'site_slogan', label: 'شعار', wide: true },
  { key: 'site_description', label: 'توضیح کوتاه سایت', wide: true, textarea: true },
  { key: 'phone', label: 'تلفن', dir: 'ltr' },
  { key: 'email', label: 'ایمیل', dir: 'ltr' },
  { key: 'instagram', label: 'اینستاگرام', dir: 'ltr' },
  { key: 'telegram', label: 'تلگرام', dir: 'ltr' },
  { key: 'whatsapp', label: 'واتساپ', dir: 'ltr' },
  { key: 'work_hours', label: 'ساعات کاری' },
  { key: 'address', label: 'آدرس', wide: true },
  { key: 'footer_text', label: 'متن فوتر', wide: true },
  { key: 'about_text', label: 'درباره آموزشگاه', wide: true, textarea: true },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiGet('/settings')
      .then((data) => setSettings(data.settings))
      .catch((err) => setError(err.message));
  }, []);

  const set = (key) => (event) => {
    setSaved(false);
    setSettings((prev) => ({ ...prev, [key]: event.target.value }));
  };

  async function save() {
    setSaving(true);
    setError('');
    try {
      await apiPut('/settings', settings);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (error && !settings) return <div className="alert alert-error">{error}</div>;
  if (!settings) return <div className="skeleton-block">در حال بارگذاری…</div>;

  return (
    <div className="stack">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2>اطلاعات سایت و راه‌های ارتباطی</h2>
          <span className="muted">این اطلاعات در سایت عمومی و فوتر نمایش داده می‌شود</span>
        </div>

        <div className="form-grid-2">
          {FIELDS.map((field) => (
            <label key={field.key} className={`field ${field.wide ? 'field-wide' : ''}`}>
              <span>{field.label}</span>
              {field.textarea ? (
                <textarea rows="3" dir={field.dir} value={settings[field.key] || ''} onChange={set(field.key)} />
              ) : (
                <input dir={field.dir} value={settings[field.key] || ''} onChange={set(field.key)} />
              )}
            </label>
          ))}
        </div>

        {error ? <div className="form-error" style={{ marginTop: 16 }}>{error}</div> : null}

        <div className="form-actions">
          {saved ? <span className="saved-hint">تغییرات ذخیره شد ✓</span> : null}
          <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
            {saving ? 'در حال ذخیره…' : 'ذخیره تنظیمات'}
          </button>
        </div>
      </div>
    </div>
  );
}
