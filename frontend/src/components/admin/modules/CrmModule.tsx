import { Crown, PhoneCall, Search, UserCheck } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { crmApi } from '../../../services/erpApi';
import { CrmCustomer, CustomerSegment } from '../../../types/erp';
import { formatCurrency, formatDate } from '../../../utils/format';

interface CrmModuleProps {
  onNotify: (message: string) => void;
}

const SEGMENT_LABELS: Record<CustomerSegment, string> = {
  vip: 'Khách VIP',
  regular: 'Thân thiết',
  new: 'Khách mới',
};

export function CrmModule({ onNotify }: CrmModuleProps) {
  const [customers, setCustomers] = useState<CrmCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<CustomerSegment | 'all'>('all');

  const [selected, setSelected] = useState<CrmCustomer | null>(null);
  const [editSegment, setEditSegment] = useState<CustomerSegment>('new');
  const [editTags, setEditTags] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await crmApi.getCustomers();
      setCustomers(res.customers);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được dữ liệu CRM.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  function openCustomer(c: CrmCustomer) {
    setSelected(c);
    setEditSegment(c.segment);
    setEditTags(c.tags.join(', '));
    setEditNotes(c.notes);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const matchSeg = segmentFilter === 'all' || c.segment === segmentFilter;
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q);
      return matchSeg && matchSearch;
    });
  }, [customers, search, segmentFilter]);

  const vipCount = customers.filter((c) => c.segment === 'vip').length;
  const totalLtv = customers.reduce((sum, c) => sum + c.totalSpent, 0);

  async function handleSaveCustomer(e: FormEvent, markContacted = false) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const tags = editTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await crmApi.updateCustomer(selected.email, {
        segment: editSegment,
        tags,
        notes: editNotes,
        markContacted,
      });
      await loadCustomers();
      setSelected((prev) =>
        prev
          ? {
              ...prev,
              segment: editSegment,
              tags,
              notes: editNotes,
              lastContactAt: markContacted ? new Date().toISOString() : prev.lastContactAt,
            }
          : null
      );
      onNotify(`Đã cập nhật hồ sơ chăm sóc ${selected.name}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không lưu được ghi chú CRM.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-section">
      <div className="section-header">
        <div>
          <h2>Quản trị quan hệ khách hàng (CRM)</h2>
          <p className="muted-text">
            Tổng hợp hồ sơ khách mua hàng &amp; tài khoản, phân hạng VIP và nhật ký chăm sóc
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadCustomers}>
          Làm mới
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon kpi-blue">
            <UserCheck size={20} />
          </div>
          <div>
            <span>Tổng khách hàng</span>
            <strong>{customers.length}</strong>
            <small>Bao gồm cả khách vãng lai đã đặt đơn</small>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon kpi-amber">
            <Crown size={20} />
          </div>
          <div>
            <span>Nhóm khách VIP</span>
            <strong>{vipCount}</strong>
            <small>Chi tiêu từ 5.000.000đ hoặc ≥ 5 đơn</small>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon kpi-green">
            <PhoneCall size={20} />
          </div>
          <div>
            <span>Tổng giá trị vòng đời (LTV)</span>
            <strong>{formatCurrency(totalLtv)}</strong>
            <small>Từ các đơn hàng hợp lệ</small>
          </div>
        </div>
      </div>

      <div className="admin-grid">
        <div className="admin-card">
          <div className="admin-filter-bar">
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên, email, SĐT..."
              />
            </div>
            <select
              value={segmentFilter}
              onChange={(e) => setSegmentFilter(e.target.value as CustomerSegment | 'all')}
            >
              <option value="all">Tất cả hạng</option>
              <option value="vip">Khách VIP</option>
              <option value="regular">Thân thiết</option>
              <option value="new">Khách mới</option>
            </select>
          </div>

          {loading ? (
            <p className="page-status">Đang tải danh sách khách hàng...</p>
          ) : filtered.length === 0 ? (
            <p className="page-status">Không có khách hàng phù hợp.</p>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Khách hàng</th>
                    <th>Hạng</th>
                    <th>Số đơn</th>
                    <th>Tổng chi tiêu</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.email}>
                      <td>
                        <strong>{c.name}</strong>
                        <div>
                          <small>{c.email}</small>
                        </div>
                        {c.phone && (
                          <div>
                            <small>{c.phone}</small>
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            c.segment === 'vip'
                              ? 'status-delivered'
                              : c.segment === 'regular'
                                ? 'status-confirmed'
                                : 'status-pending'
                          }`}
                        >
                          {SEGMENT_LABELS[c.segment]}
                        </span>
                      </td>
                      <td>{c.orderCount}</td>
                      <td>{formatCurrency(c.totalSpent)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openCustomer(c)}
                        >
                          Chăm sóc
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="admin-card">
          <h3>Hồ sơ chăm sóc chi tiết</h3>
          {!selected ? (
            <p className="muted-text">
              Chọn một khách hàng ở bảng bên cạnh để cập nhật phân hạng, gắn thẻ và ghi chú tư vấn.
            </p>
          ) : (
            <form onSubmit={(e) => handleSaveCustomer(e, false)}>
              <div className="admin-subcard" style={{ marginBottom: '1rem' }}>
                <p>
                  <strong>{selected.name}</strong> ({selected.email})
                </p>
                <p>
                  Số điện thoại: <strong>{selected.phone || 'Chưa cập nhật'}</strong>
                </p>
                <p>
                  Đơn hàng: <strong>{selected.orderCount}</strong> • Chi tiêu:{' '}
                  <strong>{formatCurrency(selected.totalSpent)}</strong>
                </p>
                {selected.lastContactAt && (
                  <p>Liên hệ gần nhất: {formatDate(selected.lastContactAt)}</p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="crm-seg">Phân hạng khách hàng</label>
                <select
                  id="crm-seg"
                  value={editSegment}
                  onChange={(e) => setEditSegment(e.target.value as CustomerSegment)}
                >
                  <option value="new">Khách mới</option>
                  <option value="regular">Thân thiết</option>
                  <option value="vip">Khách VIP</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="crm-tags">Nhãn phân loại (cách nhau bởi dấu phẩy)</label>
                <input
                  id="crm-tags"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="VD: Mua sỉ, Thích phụ kiện, Cần gọi lại"
                />
              </div>

              <div className="form-group">
                <label htmlFor="crm-notes">Ghi chú CSKH</label>
                <textarea
                  id="crm-notes"
                  rows={4}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Ghi lại lịch sử tư vấn, sở thích, mã ưu đãi đã gửi..."
                />
              </div>

              <div className="modal-actions-end">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving}
                  onClick={(e) => handleSaveCustomer(e, true)}
                >
                  <PhoneCall size={15} />
                  <span>Đánh dấu đã liên hệ</span>
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
