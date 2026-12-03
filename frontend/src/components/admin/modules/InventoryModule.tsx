import { ArrowDownToLine, ArrowUpFromLine, Boxes, Download, RefreshCw } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { inventoryApi } from '../../../services/erpApi';
import { InventorySummary, StockMovement, StockMovementType } from '../../../types/erp';
import { Product } from '../../../types';
import { downloadCsv } from '../../../utils/exportCsv';
import { formatCurrency, formatDate } from '../../../utils/format';

interface InventoryModuleProps {
  onProductsChanged: () => void;
  onNotify: (message: string) => void;
}

const MOVEMENT_LABELS: Record<StockMovementType, string> = {
  import: 'Nhập kho',
  export: 'Xuất kho',
  adjustment: 'Kiểm kê',
  order_sale: 'Bán hàng',
  order_cancel: 'Hoàn hủy đơn',
};

export function InventoryModule({ onProductsChanged, onNotify }: InventoryModuleProps) {
  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);

  const [productId, setProductId] = useState('');
  const [adjustType, setAdjustType] = useState<'import' | 'export' | 'adjustment'>('import');
  const [quantity, setQuantity] = useState('10');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await inventoryApi.getOverview();
      setSummary(res.summary);
      setProducts(res.products);
      setMovements(res.movements);
      if (res.products.length > 0 && !productId) {
        setProductId(res.products[0].id);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được dữ liệu kho.');
    } finally {
      setLoading(false);
    }
  }, [onNotify, productId]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  async function handleAdjust(e: FormEvent) {
    e.preventDefault();
    if (!productId) return;
    setSaving(true);
    try {
      const res = await inventoryApi.adjustStock({
        productId,
        type: adjustType,
        quantity: Number(quantity),
        note,
      });
      setNote('');
      onProductsChanged();
      await loadInventory();
      onNotify(`Đã cập nhật tồn kho "${res.product.name}" (còn ${res.product.stock}).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Điều chỉnh kho thất bại.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-section">
      <div className="section-header">
        <div>
          <h2>Quản lý kho (Inventory)</h2>
          <p className="muted-text">Theo dõi tồn kho, nhập/xuất/kiểm kê và lịch sử biến động từng SKU</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadCsv(
                `duaduashop-inventory-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Sản phẩm', 'Danh mục', 'Giá bán', 'Tồn kho', 'Giá trị tồn'],
                products.map((p) => [p.name, p.category, p.price, p.stock, p.price * p.stock])
              )
            }
          >
            <Download size={14} />
            <span>Xuất CSV</span>
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadInventory}>
            <RefreshCw size={14} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {summary && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-icon kpi-blue">
              <Boxes size={20} />
            </div>
            <div>
              <span>Tổng mã & Số lượng</span>
              <strong>{summary.totalUnits} sp</strong>
              <small>{summary.totalSkus} mã hàng đang quản lý</small>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon kpi-green">
              <ArrowDownToLine size={20} />
            </div>
            <div>
              <span>Giá trị tồn kho ước tính</span>
              <strong>{formatCurrency(summary.inventoryValue)}</strong>
              <small>Tính theo giá niêm yết</small>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon kpi-amber">
              <ArrowUpFromLine size={20} />
            </div>
            <div>
              <span>Cảnh báo tồn kho</span>
              <strong>{summary.lowStockCount} sắp hết</strong>
              <small>{summary.outOfStockCount} sản phẩm hết hàng</small>
            </div>
          </div>
        </div>
      )}

      <div className="admin-grid">
        <form onSubmit={handleAdjust} className="admin-card">
          <h3>Phiếu điều chỉnh kho</h3>
          <div className="form-group">
            <label htmlFor="inv-product">Sản phẩm</label>
            <select
              id="inv-product"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Hiện có: {p.stock})
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="inv-type">Loại nghiệp vụ</label>
              <select
                id="inv-type"
                value={adjustType}
                onChange={(e) =>
                  setAdjustType(e.target.value as 'import' | 'export' | 'adjustment')
                }
              >
                <option value="import">Nhập thêm (+)</option>
                <option value="export">Xuất kho (-)</option>
                <option value="adjustment">Kiểm kê (chốt tồn mới)</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="inv-qty">
                {adjustType === 'adjustment' ? 'Tồn thực tế' : 'Số lượng'}
              </label>
              <input
                id="inv-qty"
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="inv-note">Lý do / Ghi chú</label>
            <input
              id="inv-note"
              required
              minLength={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Nhập bổ sung lô hàng tháng 12"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
            {saving ? 'Đang cập nhật...' : 'Xác nhận phiếu kho'}
          </button>
        </form>

        <div className="admin-card">
          <h3>Tồn kho hiện tại</h3>
          {loading ? (
            <p className="page-status">Đang tải...</p>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Danh mục</th>
                    <th>Tồn kho</th>
                    <th>Giá trị</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>{p.category}</td>
                      <td>
                        <span className={`stock-pill ${p.stock > 5 ? 'in-stock' : 'out-stock'}`}>
                          {p.stock}
                        </span>
                      </td>
                      <td>{formatCurrency(p.price * p.stock)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="admin-card" style={{ marginTop: '1.25rem' }}>
        <h3>Lịch sử xuất / nhập kho gần đây</h3>
        {movements.length === 0 ? (
          <p className="muted-text">Chưa có biến động kho nào được ghi nhận.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Sản phẩm</th>
                  <th>Loại</th>
                  <th>Thay đổi</th>
                  <th>Tồn sau</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td>{formatDate(m.createdAt)}</td>
                    <td>{m.productName}</td>
                    <td>
                      <span className="status-badge status-confirmed">
                        {MOVEMENT_LABELS[m.type]}
                      </span>
                    </td>
                    <td>
                      <strong
                        style={{
                          color: m.quantityChange >= 0 ? 'var(--success)' : 'var(--danger)',
                        }}
                      >
                        {m.quantityChange >= 0 ? `+${m.quantityChange}` : m.quantityChange}
                      </strong>
                    </td>
                    <td>{m.stockAfter}</td>
                    <td>
                      {m.note} {m.referenceCode ? `(${m.referenceCode})` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
