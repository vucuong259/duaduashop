import { Copy, ExternalLink, LayoutTemplate, Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { landingPagesApi } from '../../services/api';
import { LandingPage } from '../../types';
import { formatDate } from '../../utils/format';
import { LandingPageEditorModal } from './LandingPageEditorModal';

interface LandingPagesPanelProps {
  onNotify: (message: string) => void;
  onOpenLandingPage: (slug: string, queryString?: string) => void;
}

export function LandingPagesPanel({ onNotify, onOpenLandingPage }: LandingPagesPanelProps) {
  const [pages, setPages] = useState<LandingPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<LandingPage | null>(null);

  const loadPages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await landingPagesApi.list();
      setPages(res.landingPages);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được danh sách landing page.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadPages();
  }, [loadPages]);

  async function handleDelete(page: LandingPage) {
    if (!window.confirm(`Xóa landing page "${page.title}" (/lp/${page.slug})?`)) return;
    try {
      await landingPagesApi.remove(page.id);
      setPages((prev) => prev.filter((p) => p.id !== page.id));
      onNotify(`Đã xóa "${page.title}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa landing page.');
    }
  }

  function handleCopyLink(page: LandingPage) {
    const vars = Object.entries(page.defaultVariables || {});
    const params = new URLSearchParams();
    for (const [k, v] of vars.slice(0, 2)) {
      params.set(k, v);
    }
    const qs = params.toString();
    const url = `${window.location.origin}/lp/${page.slug}${qs ? `?${qs}` : ''}`;
    navigator.clipboard?.writeText(url);
    onNotify(`Đã copy link: /lp/${page.slug}`);
  }

  return (
    <div className="admin-section">
      <div className="section-header">
        <div>
          <h2>Quản lý Landing Page</h2>
          <p className="muted-text">
            Cấu hình HTML động với biến <code>{'{{ten_bien}}'}</code> và truyền tham số qua URL{' '}
            <code>/lp/slug?ten_bien=...</code>
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingPage(null);
            setEditorOpen(true);
          }}
        >
          <Plus size={16} />
          <span>Tạo Landing Page</span>
        </button>
      </div>

      <div className="admin-card">
        {loading ? (
          <p className="page-status">Đang tải danh sách landing page...</p>
        ) : pages.length === 0 ? (
          <div className="empty-state">
            <LayoutTemplate size={40} />
            <p>Chưa có landing page nào. Hãy tạo trang đầu tiên!</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tiêu đề & Đường dẫn</th>
                  <th>Biến mặc định</th>
                  <th>Trạng thái</th>
                  <th>Lượt xem</th>
                  <th>Cập nhật</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {pages.map((page) => {
                  const varKeys = Object.keys(page.defaultVariables || {});
                  return (
                    <tr key={page.id}>
                      <td>
                        <strong>{page.title}</strong>
                        <div>
                          <code>/lp/{page.slug}</code>
                        </div>
                      </td>
                      <td>
                        <div className="chip-list">
                          {varKeys.length === 0 ? (
                            <span className="muted-text">—</span>
                          ) : (
                            varKeys.map((k) => (
                              <span key={k} className="var-chip assigned">
                                {`{{${k}}}`}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`stock-pill ${page.published ? 'in-stock' : 'out-stock'}`}
                        >
                          {page.published ? 'Công khai' : 'Bản nháp'}
                        </span>
                      </td>
                      <td>{page.views}</td>
                      <td>{formatDate(page.updatedAt)}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Mở xem Landing Page"
                            onClick={() =>
                              onOpenLandingPage(page.slug, page.published ? '' : '?preview=1')
                            }
                          >
                            <ExternalLink size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Copy link kèm biến"
                            onClick={() => handleCopyLink(page)}
                          >
                            <Copy size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Chỉnh sửa HTML & biến"
                            onClick={() => {
                              setEditingPage(page);
                              setEditorOpen(true);
                            }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Xóa"
                            onClick={() => handleDelete(page)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <LandingPageEditorModal
        open={editorOpen}
        editingPage={editingPage}
        onClose={() => setEditorOpen(false)}
        onSaved={(msg) => {
          loadPages();
          onNotify(msg);
        }}
      />
    </div>
  );
}
