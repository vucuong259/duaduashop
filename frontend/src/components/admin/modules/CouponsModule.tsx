import { Plus, Power, Tag, Trash2 } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { couponsApi } from '../../../services/api';
import { Coupon } from '../../../types';
import { formatCurrency, formatDate } from '../../../utils/format';

interface CouponsModuleProps {
  onNotify: (message: string) => void;
}

export function CouponsModule({ onNotify }: CouponsModuleProps) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);

  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState('15');
  const [minOrderValue, setMinOrderValue] = useState('300000');
  const [maxDiscount, setMaxDiscount] = useState('200000');
  const [usageLimit, setUsageLimit] = useState('100');
  const [saving, setSaving] = useState(false);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await couponsApi.list();
      setCoupons(res.coupons);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được mã giảm giá.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await couponsApi.create({
        code: code.trim().toUpperCase(),
        description,
        discountType,
        discountValue: Number(discountValue),
        minOrderValue: Number(minOrderValue) || 0,
        maxDiscount: discountType === 'percent' && maxDiscount ? Number(maxDiscount) : undefined,
        usageLimit: usageLimit ? Number(usageLimit) : undefined,
        active: true,
      });
      setCoupons((prev) => [res.coupon, ...prev]);
      setCode('');
      setDescription('');
      onNotify(`Đã tạo mã giảm giá ${res.coupon.code}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tạo được mã giảm giá.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(coupon: Coupon) {
    try {
      const res = await couponsApi.update(coupon.id, { active: !coupon.active });
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? res.coupon : c)));
      onNotify(
        res.coupon.active ? `Đã kích hoạt mã ${coupon.code}.` : `Đã tạm ngưng mã ${coupon.code}.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không đổi được trạng thái.');
    }
  }

  async function handleDelete(coupon: Coupon) {
    if (!window.confirm(`Xóa mã giảm giá ${coupon.code}?`)) return;
    try {
      await couponsApi.remove(coupon.id);
      setCoupons((prev) => prev.filter((c) => c.id !== coupon.id));
      onNotify(`Đã xóa mã ${coupon.code}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không xóa được mã giảm giá.');
    }
  }

  return (
    <div className="admin-section">
      <div className="section-header">
        <div>
          <h2>Khuyến mãi &amp; Mã giảm giá</h2>
          <p className="muted-text">
            Tạo mã giảm giá dùng chung trên Website, Landing Page và đơn POS tại quầy
          </p>
        </div>
      </div>

      <div className="admin-grid">
        <form onSubmit={handleCreate} className="admin-card">
          <h3>Tạo mã giảm giá mới</h3>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cp-code">Mã code</label>
              <input
                id="cp-code"
                required
                minLength={3}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                placeholder="SALE20"
              />
            </div>
            <div className="form-group">
              <label htmlFor="cp-type">Loại giảm</label>
              <select
                id="cp-type"
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
              >
                <option value="percent">Theo phần trăm (%)</option>
                <option value="fixed">Số tiền cố định (VNĐ)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="cp-desc">Mô tả chương trình</label>
            <input
              id="cp-desc"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="VD: Giảm 15% mừng khai trương"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cp-val">
                {discountType === 'percent' ? 'Phần trăm (%)' : 'Số tiền giảm (VNĐ)'}
              </label>
              <input
                id="cp-val"
                type="number"
                min={1}
                max={discountType === 'percent' ? 100 : undefined}
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="cp-min">Đơn tối thiểu (VNĐ)</label>
              <input
                id="cp-min"
                type="number"
                min={0}
                value={minOrderValue}
                onChange={(e) => setMinOrderValue(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            {discountType === 'percent' && (
              <div className="form-group">
                <label htmlFor="cp-max">Giảm tối đa (VNĐ)</label>
                <input
                  id="cp-max"
                  type="number"
                  min={1000}
                  value={maxDiscount}
                  onChange={(e) => setMaxDiscount(e.target.value)}
                />
              </div>
            )}
            <div className="form-group">
              <label htmlFor="cp-limit">Giới hạn lượt dùng</label>
              <input
                id="cp-limit"
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
            <Plus size={16} />
            <span>{saving ? 'Đang tạo...' : 'Phát hành mã giảm giá'}</span>
          </button>
        </form>

        <div className="admin-card">
          <h3>Danh sách mã khuyến mãi ({coupons.length})</h3>
          {loading ? (
            <p className="page-status">Đang tải...</p>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Ưu đãi</th>
                    <th>Lượt dùng</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Tag size={14} />
                          <strong>{c.code}</strong>
                        </div>
                        <small className="muted-text">{c.description}</small>
                      </td>
                      <td>
                        <strong>
                          {c.discountType === 'percent'
                            ? `${c.discountValue}%`
                            : formatCurrency(c.discountValue)}
                        </strong>
                        <div>
                          <small>
                            Tối thiểu: {formatCurrency(c.minOrderValue)}
                            {c.maxDiscount ? ` • Tối đa: ${formatCurrency(c.maxDiscount)}` : ''}
                          </small>
                        </div>
                      </td>
                      <td>
                        {c.usedCount} / {c.usageLimit ?? '∞'}
                        <div>
                          <small>{formatDate(c.createdAt)}</small>
                        </div>
                      </td>
                      <td>
                        <span className={`stock-pill ${c.active ? 'in-stock' : 'out-stock'}`}>
                          {c.active ? 'Đang chạy' : 'Tạm ngưng'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title={c.active ? 'Tạm ngưng' : 'Kích hoạt'}
                            onClick={() => handleToggle(c)}
                          >
                            <Power size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Xóa"
                            onClick={() => handleDelete(c)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
