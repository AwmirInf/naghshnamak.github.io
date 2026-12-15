import { useEffect, useMemo, useState } from 'react';
import { apiDelete, apiGet, apiPatch, apiPost, imageUrl, uploadImage } from '../api.js';
import { formatNumber, formatToman } from '../format.js';
import Modal from '../components/Modal.jsx';
import Icon from '../components/Icon.jsx';
import Select from '../components/Select.jsx';
import Toggle from '../components/Toggle.jsx';

function emptyCourse(type) {
  return {
    title: '',
    slug: '',
    type,
    departmentId: '',
    summary: '',
    description: '',
    curriculum: [],
    image: '',
    price: 0,
    discountPercent: 0,
    durationText: '',
    scheduleText: '',
    capacity: '',
    isActive: true,
    isFeatured: false,
    sortOrder: 0,
  };
}

function courseToForm(course) {
  return {
    title: course.title,
    slug: course.slug,
    type: course.type,
    departmentId: course.departmentId ? String(course.departmentId) : '',
    summary: course.summary || '',
    description: course.description || '',
    curriculum: Array.isArray(course.curriculum) ? course.curriculum : [],
    image: course.image || '',
    price: course.price,
    discountPercent: course.discountPercent,
    durationText: course.durationText || '',
    scheduleText: course.scheduleText || '',
    capacity: course.capacity ? String(course.capacity) : '',
    isActive: course.isActive,
    isFeatured: course.isFeatured,
    sortOrder: course.sortOrder,
  };
}

function CourseForm({ form, setForm, departments }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState(() => new Set());

  const toggleGroupEditor = (groupIndex) =>
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupIndex)) next.delete(groupIndex);
      else next.add(groupIndex);
      return next;
    });

  const groupCount = (form.curriculum || []).length;
  const allCollapsed =
    groupCount > 0 && (form.curriculum || []).every((_, index) => collapsedGroups.has(index));

  const toggleAllGroups = () => {
    setCollapsedGroups(
      allCollapsed ? new Set() : new Set((form.curriculum || []).map((_, index) => index)),
    );
  };

  const set = (key) => (event) => {
    const target = event.target;
    const value = target.type === 'checkbox' ? target.checked : target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateCurriculum = (updater) =>
    setForm((prev) => ({ ...prev, curriculum: updater(prev.curriculum || []) }));

  const addCurriculumGroup = () => {
    const newIndex = (form.curriculum || []).length;
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      next.delete(newIndex);
      return next;
    });
    updateCurriculum((groups) => [...groups, { title: '', text: '', items: [] }]);
  };

  const updateCurriculumGroup = (groupIndex, patch) =>
    updateCurriculum((groups) =>
      groups.map((group, index) => (index === groupIndex ? { ...group, ...patch } : group)),
    );

  const removeCurriculumGroup = (groupIndex) =>
    updateCurriculum((groups) => groups.filter((_, index) => index !== groupIndex));

  const addCurriculumItem = (groupIndex) =>
    updateCurriculum((groups) =>
      groups.map((group, index) =>
        index === groupIndex ? { ...group, items: [...(group.items || []), ''] } : group,
      ),
    );

  const updateCurriculumItem = (groupIndex, itemIndex, value) =>
    updateCurriculum((groups) =>
      groups.map((group, index) =>
        index === groupIndex
          ? { ...group, items: (group.items || []).map((item, i) => (i === itemIndex ? value : item)) }
          : group,
      ),
    );

  const removeCurriculumItem = (groupIndex, itemIndex) =>
    updateCurriculum((groups) =>
      groups.map((group, index) =>
        index === groupIndex
          ? { ...group, items: (group.items || []).filter((_, i) => i !== itemIndex) }
          : group,
      ),
    );

  async function onFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const { url } = await uploadImage(file);
      setForm((prev) => ({ ...prev, image: url }));
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  const preview = imageUrl(form.image);
  const final = Math.round(Number(form.price || 0) * (1 - Math.min(Number(form.discountPercent) || 0, 100) / 100));

  return (
    <div className="form-stack">
      <div className="form-grid-2">
        <label className="field">
          <span>عنوان *</span>
          <input value={form.title} onChange={set('title')} placeholder="مثلاً دوره تخصصی شلواردوزی" />
        </label>
        <label className="field">
          <span>نامک (slug)</span>
          <input value={form.slug} onChange={set('slug')} dir="ltr" placeholder="خالی بگذارید تا خودکار ساخته شود" />
        </label>
        <div className="field">
          <span>دپارتمان</span>
          <Select
            value={form.departmentId}
            onChange={(value) => setForm((prev) => ({ ...prev, departmentId: value }))}
            options={[
              { value: '', label: 'بدون دپارتمان' },
              ...departments.map((department) => ({ value: String(department.id), label: department.title })),
            ]}
          />
        </div>
        <label className="field">
          <span>ترتیب نمایش</span>
          <input type="number" min="0" value={form.sortOrder} onChange={set('sortOrder')} />
          <small className="muted">عدد کمتر = بالاتر در سایت</small>
        </label>
      </div>

      <label className="field">
        <span>خلاصه (روی کارت سایت نمایش داده می‌شود)</span>
        <textarea rows="2" value={form.summary} onChange={set('summary')} maxLength={600} />
      </label>

      <label className="field">
        <span>توضیحات کامل</span>
        <textarea rows="4" value={form.description} onChange={set('description')} />
      </label>

      <div className="field">
        <span>سرفصل‌ها، شرایط و مدرک</span>
        <small className="muted">
          هر گروه در صفحه دوره به‌صورت یک بخش نمایش داده می‌شود؛ مثلاً «سرفصل‌های فنی و مدل‌سازی» یا «شرایط و مدرک».
        </small>
        <div className="curriculum-editor">
          {groupCount > 0 ? (
            <div className="curriculum-editor-head">
              <button type="button" className="btn btn-ghost btn-sm" onClick={toggleAllGroups}>
                {allCollapsed ? 'باز کردن همه' : 'بستن همه'}
              </button>
            </div>
          ) : null}
          {(form.curriculum || []).map((group, groupIndex) => {
            const isCollapsed = collapsedGroups.has(groupIndex);
            return (
              <div className="curriculum-group-editor" key={groupIndex}>
                <div className="curriculum-group-head">
                  <span className="curriculum-group-index">{formatNumber(groupIndex + 1)}</span>
                  <input
                    value={group.title}
                    onChange={(event) => updateCurriculumGroup(groupIndex, { title: event.target.value })}
                    placeholder="عنوان گروه، مثلاً سرفصل‌های فنی و مدل‌سازی"
                  />
                  <button
                    type="button"
                    className={`icon-btn curriculum-collapse ${isCollapsed ? 'collapsed' : ''}`}
                    onClick={() => toggleGroupEditor(groupIndex)}
                    title={isCollapsed ? 'باز کردن' : 'بستن'}
                    aria-expanded={!isCollapsed}
                  >
                    <Icon name="chevron" size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => removeCurriculumGroup(groupIndex)}
                    title="حذف گروه"
                  >
                    <Icon name="trash" size={17} />
                  </button>
                </div>

                {!isCollapsed ? (
                  <>
                    <textarea
                      rows="2"
                      value={group.text || ''}
                      onChange={(event) => updateCurriculumGroup(groupIndex, { text: event.target.value })}
                      placeholder="توضیح متنی این گروه (اختیاری)"
                    />
                    {(group.items || []).map((item, itemIndex) => (
                      <div className="curriculum-item-row" key={itemIndex}>
                        <span className="curriculum-bullet">◆</span>
                        <input
                          value={item}
                          onChange={(event) => updateCurriculumItem(groupIndex, itemIndex, event.target.value)}
                          placeholder="مثلاً اندازه‌گیری و رسم الگو"
                        />
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => removeCurriculumItem(groupIndex, itemIndex)}
                          title="حذف آیتم"
                        >
                          <Icon name="close" size={15} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => addCurriculumItem(groupIndex)}
                    >
                      <Icon name="plus" size={15} /> افزودن آیتم
                    </button>
                  </>
                ) : (
                  <span className="curriculum-collapsed-hint">
                    {formatNumber((group.items || []).length)} آیتم — برای ویرایش باز کنید
                  </span>
                )}
              </div>
            );
          })}
          <button type="button" className="btn btn-outline btn-sm" onClick={addCurriculumGroup}>
            <Icon name="plus" size={15} /> افزودن گروه سرفصل
          </button>
        </div>
      </div>

      <div className="form-grid-2">
        <label className="field">
          <span>شهریه (تومان)</span>
          <input type="number" min="0" step="1000" value={form.price} onChange={set('price')} />
          <small className="muted">صفر یعنی «توافقی»</small>
        </label>
        <label className="field">
          <span>درصد تخفیف</span>
          <input type="number" min="0" max="100" value={form.discountPercent} onChange={set('discountPercent')} />
          <small className="muted">مبلغ نهایی: {formatToman(final)}</small>
        </label>
        <label className="field">
          <span>مدت دوره</span>
          <input value={form.durationText} onChange={set('durationText')} placeholder="مثلاً ۳ ماه • ۲۴ جلسه" />
        </label>
        <label className="field">
          <span>زمان‌بندی</span>
          <input value={form.scheduleText} onChange={set('scheduleText')} placeholder="هفته‌ای ۲ جلسه ۳ ساعته" />
        </label>
        <label className="field">
          <span>ظرفیت</span>
          <input type="number" min="1" value={form.capacity} onChange={set('capacity')} placeholder="بدون محدودیت" />
        </label>
      </div>

      <div className="field">
        <span>تصویر</span>
        <div className="image-field">
          {preview ? <img src={preview} alt="" className="image-preview" /> : <div className="image-placeholder">بدون تصویر</div>}
          <div className="image-field-controls">
            <input value={form.image} onChange={set('image')} dir="ltr" placeholder="نام فایل یا آدرس تصویر" />
            <label className="btn btn-ghost file-btn">
              <Icon name="upload" size={17} />
              {uploading ? 'در حال بارگذاری…' : 'بارگذاری تصویر'}
              <input type="file" accept="image/*" onChange={onFile} disabled={uploading} hidden />
            </label>
            {uploadError ? <div className="form-error">{uploadError}</div> : null}
          </div>
        </div>
      </div>

      <div className="toggle-row">
        <Toggle checked={form.isActive} onChange={set('isActive')} label="فعال و قابل نمایش در سایت" />
        <Toggle checked={form.isFeatured} onChange={set('isFeatured')} label="دوره ویژه" />
      </div>
    </div>
  );
}

export default function CoursesPage({ type }) {
  const isWorkshop = type === 'WORKSHOP';
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [modal, setModal] = useState(null); // { mode: 'create' | 'edit', id? }
  const [form, setForm] = useState(emptyCourse(type));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({ type });
      if (search.trim()) query.set('q', search.trim());
      if (departmentFilter) query.set('departmentId', departmentFilter);
      const data = await apiGet(`/courses?${query.toString()}`);
      setCourses(data.courses);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    apiGet('/departments').then((data) => setDepartments(data.departments)).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, departmentFilter, type]);

  const stats = useMemo(() => {
    const active = courses.filter((course) => course.isActive).length;
    const discounted = courses.filter((course) => course.discountPercent > 0).length;
    return { total: courses.length, active, discounted };
  }, [courses]);

  function openCreate() {
    const nextOrder = courses.reduce((max, course) => Math.max(max, course.sortOrder || 0), 0) + 1;
    setForm({ ...emptyCourse(type), sortOrder: nextOrder });
    setFormError('');
    setModal({ mode: 'create' });
  }

  function openEdit(course) {
    setForm(courseToForm(course));
    setFormError('');
    setModal({ mode: 'edit', id: course.id });
  }

  async function save() {
    if (!form.title.trim()) {
      setFormError('عنوان را وارد کنید');
      return;
    }
    setSaving(true);
    setFormError('');
    const body = {
      ...form,
      type,
      departmentId: form.departmentId ? Number(form.departmentId) : null,
      capacity: form.capacity ? Number(form.capacity) : null,
      price: Number(form.price || 0),
      discountPercent: Number(form.discountPercent || 0),
      sortOrder: Number(form.sortOrder || 0),
      curriculum: (form.curriculum || [])
        .filter((group) => group.title.trim())
        .map((group) => ({
          title: group.title.trim(),
          text: (group.text || '').trim(),
          items: (group.items || []).map((item) => item.trim()).filter(Boolean),
        })),
    };
    try {
      if (modal.mode === 'create') await apiPost('/courses', body);
      else await apiPatch(`/courses/${modal.id}`, body);
      setModal(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(course) {
    if (!window.confirm(`«${course.title}» حذف شود؟ این کار قابل بازگشت نیست.`)) return;
    try {
      await apiDelete(`/courses/${course.id}`);
      await load();
    } catch (err) {
      window.alert(err.message);
    }
  }

  return (
    <div className="stack">
      <div className="toolbar">
        <div className="toolbar-filters">
          <div className="search-box">
            <Icon name="search" size={18} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جستجوی عنوان…" />
          </div>
          {!isWorkshop ? (
            <Select
              className="filter-select"
              value={departmentFilter}
              onChange={setDepartmentFilter}
              options={[
                { value: '', label: 'همه دپارتمان‌ها' },
                ...departments.map((department) => ({ value: String(department.id), label: department.title })),
              ]}
            />
          ) : null}
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Icon name="plus" size={18} />
          {isWorkshop ? 'ورکشاپ جدید' : 'دوره جدید'}
        </button>
      </div>

      <div className="mini-stats">
        <span>مجموع: <strong>{stats.total}</strong></span>
        <span>فعال: <strong>{stats.active}</strong></span>
        <span>دارای تخفیف: <strong>{stats.discounted}</strong></span>
        <span className="muted">ترتیب نمایش در سایت: عدد کمتر، بالاتر</span>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      <div className="panel">
        {loading ? (
          <div className="skeleton-block">در حال بارگذاری…</div>
        ) : courses.length === 0 ? (
          <div className="empty-state">
            <Icon name="book" size={34} />
            <p>هنوز {isWorkshop ? 'ورکشاپی' : 'دوره‌ای'} ثبت نشده است.</p>
            <button type="button" className="btn btn-ghost" onClick={openCreate}>
              افزودن اولین مورد
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ترتیب</th>
                  <th>عنوان</th>
                  <th>دپارتمان</th>
                  <th>شهریه</th>
                  <th>تخفیف</th>
                  <th>مبلغ نهایی</th>
                  <th>وضعیت</th>
                  <th className="col-actions">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => {
                  const final = Math.round(course.price * (1 - Math.min(course.discountPercent, 100) / 100));
                  return (
                    <tr key={course.id}>
                      <td>
                        <span className="order-badge">{formatNumber(course.sortOrder)}</span>
                      </td>
                      <td>
                        <div className="cell-title">
                          {course.image ? <img className="thumb" src={imageUrl(course.image)} alt="" /> : null}
                          <div>
                            <strong>{course.title}</strong>
                            <span className="muted" dir="ltr">
                              {course.slug}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>{course.department?.title || '—'}</td>
                      <td>{course.price ? formatToman(course.price) : 'توافقی'}</td>
                      <td>
                        {course.discountPercent > 0 ? (
                          <span className="badge badge-gold">{course.discountPercent}٪</span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>{course.price ? formatToman(final) : '—'}</td>
                      <td>
                        <span className={`badge ${course.isActive ? 'badge-enrolled' : 'badge-muted'}`}>
                          {course.isActive ? 'فعال' : 'غیرفعال'}
                        </span>
                        {course.isFeatured ? <span className="badge badge-gold">ویژه</span> : null}
                      </td>
                      <td className="col-actions">
                        <button type="button" className="icon-btn" onClick={() => openEdit(course)} title="ویرایش">
                          <Icon name="edit" size={18} />
                        </button>
                        <button type="button" className="icon-btn icon-btn-danger" onClick={() => remove(course)} title="حذف">
                          <Icon name="trash" size={18} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        wide
        title={modal?.mode === 'create' ? (isWorkshop ? 'ورکشاپ جدید' : 'دوره جدید') : 'ویرایش'}
        subtitle="اطلاعات این مورد در سایت عمومی نمایش داده می‌شود"
        footer={
          <>
            {formError ? <div className="form-error footer-error">{formError}</div> : null}
            <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>
              انصراف
            </button>
            <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? 'در حال ذخیره…' : 'ذخیره'}
            </button>
          </>
        }
      >
        <CourseForm form={form} setForm={setForm} departments={departments} />
      </Modal>
    </div>
  );
}
