import { Copy, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { landingPagesApi } from '../../services/api';
import { LandingPage } from '../../types';
import {
  extractTemplateVariables,
  renderHtmlTemplate,
  SAMPLE_LANDING_HTML,
  slugifyTitle,
} from '../../utils/template';

interface LandingPageEditorModalProps {
  open: boolean;
  editingPage: LandingPage | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface VarRow {
  key: string;
  value: string;
}

export function LandingPageEditorModal({
  open,
  editingPage,
  onClose,
  onSaved,
}: LandingPageEditorModalProps) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [published, setPublished] = useState(true);
  const [htmlTemplate, setHtmlTemplate] = useState(SAMPLE_LANDING_HTML);
  const [varRows, setVarRows] = useState<VarRow[]>([
    { key: 'ten_khach', value: 'Bạn' },
    { key: 'giam_gia', value: '30%' },
    { key: 'ma_coupon', value: 'DUADUA30' },
    { key: 'mo_ta', value: 'Săn ưu đãi chính hãng giao nhanh toàn quốc.' },
  ]);
  const [testOverrides, setTestOverrides] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setCopiedUrl(false);
    setTestOverrides({});

    if (editingPage) {
      setTitle(editingPage.title);
      setSlug(editingPage.slug);
      setSlugTouched(true);
      setPublished(editingPage.published);
      setHtmlTemplate(editingPage.htmlTemplate);
      const entries = Object.entries(editingPage.defaultVariables || {});
      setVarRows(entries.map(([key, value]) => ({ key, value })));
    } else {
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setPublished(true);
      setHtmlTemplate(SAMPLE_LANDING_HTML);
      setVarRows([
        { key: 'ten_khach', value: 'Bạn' },
        { key: 'giam_gia', value: '30%' },
        { key: 'ma_coupon', value: 'DUADUA30' },
        { key: 'mo_ta', value: 'Săn ưu đãi chính hãng giao nhanh toàn quốc.' },
      ]);
    }
  }, [open, editingPage]);

  const detectedVars = useMemo(() => extractTemplateVariables(htmlTemplate), [htmlTemplate]);

  const defaultVarMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const row of varRows) {
      const k = row.key.trim();
      if (k) map[k] = row.value;
    }
    return map;
  }, [varRows]);

  const previewVariables = useMemo(() => {
    const merged: Record<string, string> = {
      site_name: 'DuaDuaShop',
      page_title: title || 'Landing Page',
      slug: slug || 'preview',
      current_year: String(new Date().getFullYear()),
      ...defaultVarMap,
    };
    for (const [k, v] of Object.entries(testOverrides)) {
      if (v.trim() !== '') {
        merged[k] = v;
      }
    }
    return merged;
  }, [title, slug, defaultVarMap, testOverrides]);

  const previewHtml = useMemo(
    () => renderHtmlTemplate(htmlTemplate, previewVariables),
    [htmlTemplate, previewVariables]
  );

  const testQueryUrl = useMemo(() => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(testOverrides)) {
      if (v.trim() !== '') params.set(k, v);
    }
    const qs = params.toString();
    const cleanSlug = slug || 'slug-trang';
    return `/lp/${cleanSlug}${qs ? `?${qs}` : ''}`;
  }, [slug, testOverrides]);

  if (!open) return null;

  function addVariableRow(keyName = '') {
    setVarRows((prev) => {
      if (keyName && prev.some((r) => r.key.trim() === keyName)) return prev;
      return [...prev, { key: keyName, value: '' }];
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim().toLowerCase(),
        htmlTemplate,
        defaultVariables: defaultVarMap,
        published,
      };
      if (editingPage) {
        await landingPagesApi.update(editingPage.id, payload);
        onSaved(`Đã cập nhật landing page "${payload.title}".`);
      } else {
        await landingPagesApi.create(payload);
        onSaved(`Đã tạo landing page "${payload.title}".`);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu landing page.');
    } finally {
      setSaving(false);
    }
  }

  function handleCopyTestUrl() {
    const full = `${window.location.origin}${testQueryUrl}`;
    navigator.clipboard?.writeText(full);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-xl" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
          <X size={20} />
        </button>

        <div className="lp-editor-header">
          <h2>{editingPage ? `Chỉnh sửa: ${editingPage.title}` : 'Tạo Landing Page mới'}</h2>
          <p className="muted-text">
            Nhúng biến động bằng cú pháp <code>{'{{ten_bien}}'}</code> trong HTML — khi truy cập{' '}
            <code>/lp/slug?ten_bien=gia_tri</code> hệ thống sẽ tự thay giá trị tương ứng.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="lp-editor-grid">
          <div className="lp-editor-left">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="lp-title">Tiêu đề trang</label>
                <input
                  id="lp-title"
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setTitle(nextTitle);
                    if (!slugTouched) {
                      setSlug(slugifyTitle(nextTitle));
                    }
                  }}
                  placeholder="VD: Khuyến mãi 12/12"
                />
              </div>
              <div className="form-group">
                <label htmlFor="lp-slug">Đường dẫn (Slug)</label>
                <input
                  id="lp-slug"
                  required
                  pattern="[a-z0-9-]+"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                  }}
                  placeholder="khuyen-mai-12-12"
                />
              </div>
            </div>

            <div className="lp-toolbar-inline">
              <label className="checkbox-inline" style={{ marginBottom: 0 }}>
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                />
                <span>Công khai Landing Page (/lp/{slug || '...'})</span>
              </label>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setHtmlTemplate(SAMPLE_LANDING_HTML)}
              >
                <Sparkles size={14} />
                <span>Nạp HTML mẫu</span>
              </button>
            </div>

            <div className="form-group" style={{ marginTop: '0.85rem' }}>
              <label htmlFor="lp-html">Mã HTML Template</label>
              <textarea
                id="lp-html"
                className="code-textarea"
                rows={12}
                required
                value={htmlTemplate}
                onChange={(e) => setHtmlTemplate(e.target.value)}
                placeholder="<div>Xin chào {{ten_khach}}...</div>"
              />
            </div>

            {detectedVars.length > 0 && (
              <div className="lp-detected-vars">
                <span>Biến phát hiện trong HTML:</span>
                <div className="chip-list">
                  {detectedVars.map((v) => {
                    const hasDefault = Object.prototype.hasOwnProperty.call(defaultVarMap, v);
                    return (
                      <button
                        key={v}
                        type="button"
                        className={`var-chip ${hasDefault ? 'assigned' : ''}`}
                        onClick={() => addVariableRow(v)}
                        title={
                          hasDefault
                            ? 'Đã có giá trị mặc định'
                            : 'Bấm để thêm vào danh sách biến mặc định'
                        }
                      >
                        {`{{${v}}}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="lp-vars-box">
              <div className="card-header-inline">
                <strong>Giá trị mặc định cho biến</strong>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => addVariableRow('')}
                >
                  <Plus size={14} />
                  <span>Thêm biến</span>
                </button>
              </div>

              {varRows.length === 0 ? (
                <p className="muted-text">Chưa có biến mặc định nào.</p>
              ) : (
                <div className="lp-var-rows">
                  {varRows.map((row, index) => (
                    <div key={index} className="lp-var-row">
                      <input
                        placeholder="ten_bien"
                        value={row.key}
                        onChange={(e) =>
                          setVarRows((prev) =>
                            prev.map((r, i) =>
                              i === index
                                ? { ...r, key: e.target.value.replace(/\s+/g, '_') }
                                : r
                            )
                          )
                        }
                      />
                      <input
                        placeholder="Giá trị mặc định"
                        value={row.value}
                        onChange={(e) =>
                          setVarRows((prev) =>
                            prev.map((r, i) => (i === index ? { ...r, value: e.target.value } : r))
                          )
                        }
                      />
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() =>
                          setVarRows((prev) => prev.filter((_, i) => i !== index))
                        }
                        aria-label="Xóa biến"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="modal-actions-end" style={{ marginTop: '1rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Đang lưu...' : editingPage ? 'Lưu thay đổi' : 'Tạo Landing Page'}
              </button>
            </div>
          </div>

          <div className="lp-editor-right">
            <div className="lp-preview-top">
              <strong>Xem trước & Thử biến URL</strong>
              <div className="lp-url-bar">
                <code>{testQueryUrl}</code>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={handleCopyTestUrl}
                  title="Copy link thử nghiệm"
                >
                  <Copy size={14} />
                </button>
                {copiedUrl && <span className="copied-hint">Đã copy</span>}
              </div>

              {detectedVars.length > 0 && (
                <div className="lp-test-inputs">
                  {detectedVars.map((v) => (
                    <input
                      key={v}
                      placeholder={`Thử ?${v}=...`}
                      value={testOverrides[v] || ''}
                      onChange={(e) =>
                        setTestOverrides((prev) => ({ ...prev, [v]: e.target.value }))
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            <iframe
              title="Live Landing Page Preview"
              className="lp-preview-iframe"
              srcDoc={previewHtml}
              sandbox="allow-scripts"
            />
          </div>
        </form>
      </div>
    </div>
  );
}
