import { Building2, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { purchasingApi } from '../../../services/erpApi';
import { Product } from '../../../types';
import { PurchaseOrder, PurchaseOrderStatus, Supplier } from '../../../types/erp';
import { formatCurrency, formatDate } from '../../../utils/format';

interface PurchasingModuleProps {
  products: Product[];
  onProductsChanged: () => void;
  onNotify: (message: string) => void;
}

const PO_STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  draft: 'Nháp',
  ordered: 'Đã đặt NCC',
  received: 'Đã nhập kho',
  cancelled: 'Đã hủy',
};

export function PurchasingModule({
  products,
  onProductsChanged,
  onNotify,
}: PurchasingModuleProps) {
  const [tab, setTab] = useState<'orders' | 'suppliers'>('orders');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);

  // New PO form
  const [supplierId, setSupplierId] = useState('');
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('10');
  const [unitCost, setUnitCost] = useState('350000');
  const [poNote, setPoNote] = useState('');

  // New Supplier form
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supAddress, setSupAddress] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [supRes, poRes] = await Promise.all([
        purchasingApi.getSuppliers(),
        purchasingApi.getOrders(),
      ]);
      setSuppliers(supRes.suppliers);
      setOrders(poRes.purchaseOrders);
      if (supRes.suppliers.length > 0 && !supplierId) {
        setSupplierId(supRes.suppliers[0].id);
      }
      if (products.length > 0 && !productId) {
        setProductId(products[0].id);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được dữ liệu mua hàng.');
    } finally {
      setLoading(false);
    }
  }, [onNotify, products, supplierId, productId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreatePO(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await purchasingApi.createOrder({
        supplierId,
        note: poNote,
        items: [{ productId, quantity: Number(qty), unitCost: Number(unitCost) }],
      });
      setPoNote('');
      setOrders((prev) => [res.purchaseOrder, ...prev]);
      onNotify(`Đã tạo đơn nhập ${res.purchaseOrder.poCode}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Tạo đơn nhập thất bại.');
    }
  }

  async function handleUpdatePOStatus(id: string, status: PurchaseOrderStatus) {
    try {
      const res = await purchasingApi.updateOrderStatus(id, status);
      setOrders((prev) => prev.map((o) => (o.id === id ? res.purchaseOrder : o)));
      if (status === 'received') {
        onProductsChanged();
        onNotify(
          `Đơn ${res.purchaseOrder.poCode} đã nhập kho và tự động ghi sổ chi tài chính!`
        );
      } else {
        onNotify(`Đã cập nhật đơn ${res.purchaseOrder.poCode}.`);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không cập nhật được trạng thái.');
    }
  }

  async function handleCreateSupplier(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await purchasingApi.createSupplier({
        name: supName,
        contactPerson: supContact,
        phone: supPhone,
        email: supEmail,
        address: supAddress,
      });
      setSuppliers((prev) => [res.supplier, ...prev]);
      setSupName('');
      setSupContact('');
      setSupPhone('');
      setSupEmail('');
      setSupAddress('');
      onNotify(`Đã thêm nhà cung cấp "${res.supplier.name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thêm được nhà cung cấp.');
    }
  }

  async function handleDeleteSupplier(s: Supplier) {
    if (!window.confirm(`Xóa nhà cung cấp "${s.name}"?`)) return;
    try {
      await purchasingApi.deleteSupplier(s.id);
      setSuppliers((prev) => prev.filter((item) => item.id !== s.id));
      onNotify(`Đã xóa "${s.name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không xóa được nhà cung cấp.');
    }
  }

  return (
    <div className="admin-section">
      <div className="section-header">
        <div>
          <h2>Quản lý mua hàng (Purchasing)</h2>
          <p className="muted-text">
            Quản lý nhà cung cấp và đơn nhập hàng — khi bấm &quot;Đã nhập kho&quot; sẽ tự cộng tồn
            kho &amp; ghi chi phí kế toán
          </p>
        </div>
        <div className="tab-pills" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={tab === 'orders' ? 'active' : ''}
            onClick={() => setTab('orders')}
          >
            Đơn nhập hàng ({orders.length})
          </button>
          <button
            type="button"
            className={tab === 'suppliers' ? 'active' : ''}
            onClick={() => setTab('suppliers')}
          >
            Nhà cung cấp ({suppliers.length})
          </button>
        </div>
      </div>

      {tab === 'orders' ? (
        <div className="admin-grid">
          <form onSubmit={handleCreatePO} className="admin-card">
            <h3>Tạo đơn nhập hàng mới</h3>
            <div className="form-group">
              <label htmlFor="po-supplier">Nhà cung cấp</label>
              <select
                id="po-supplier"
                required
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="po-product">Sản phẩm nhập</label>
              <select
                id="po-product"
                required
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Tồn: {p.stock})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="po-qty">Số lượng</label>
                <input
                  id="po-qty"
                  type="number"
                  min={1}
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="po-cost">Đơn giá nhập (VNĐ)</label>
                <input
                  id="po-cost"
                  type="number"
                  min={1000}
                  required
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="po-note">Ghi chú</label>
              <input
                id="po-note"
                value={poNote}
                onChange={(e) => setPoNote(e.target.value)}
                placeholder="VD: Giao trước 17h"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={suppliers.length === 0 || products.length === 0}
            >
              <Plus size={16} />
              <span>Tạo đơn nhập hàng</span>
            </button>
          </form>

          <div className="admin-card">
            <h3>Danh sách đơn nhập hàng</h3>
            {loading ? (
              <p className="page-status">Đang tải...</p>
            ) : orders.length === 0 ? (
              <p className="muted-text">Chưa có đơn nhập hàng nào.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Mã PO</th>
                      <th>Nhà cung cấp</th>
                      <th>Sản phẩm</th>
                      <th>Tổng chi</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((po) => (
                      <tr key={po.id}>
                        <td>
                          <strong>{po.poCode}</strong>
                          <div>
                            <small>{formatDate(po.createdAt)}</small>
                          </div>
                        </td>
                        <td>{po.supplierName}</td>
                        <td>
                          {po.items.map((it) => (
                            <div key={it.productId}>
                              {it.productName} × {it.quantity}
                            </div>
                          ))}
                        </td>
                        <td>{formatCurrency(po.totalCost)}</td>
                        <td>
                          <span
                            className={`status-badge status-${
                              po.status === 'received'
                                ? 'delivered'
                                : po.status === 'cancelled'
                                  ? 'cancelled'
                                  : 'pending'
                            }`}
                          >
                            {PO_STATUS_LABELS[po.status]}
                          </span>
                        </td>
                        <td>
                          {(po.status === 'ordered' || po.status === 'draft') && (
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleUpdatePOStatus(po.id, 'received')}
                                title="Xác nhận nhập kho & ghi chi phí"
                              >
                                <CheckCircle2 size={14} />
                                <span>Nhập kho</span>
                              </button>
                              <button
                                type="button"
                                className="icon-btn danger"
                                onClick={() => handleUpdatePOStatus(po.id, 'cancelled')}
                                title="Hủy đơn"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="admin-grid">
          <form onSubmit={handleCreateSupplier} className="admin-card">
            <h3>Thêm nhà cung cấp</h3>
            <div className="form-group">
              <label htmlFor="sup-name">Tên nhà cung cấp</label>
              <input
                id="sup-name"
                required
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="Công ty ABC"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="sup-contact">Người liên hệ</label>
                <input
                  id="sup-contact"
                  required
                  value={supContact}
                  onChange={(e) => setSupContact(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="sup-phone">Số điện thoại</label>
                <input
                  id="sup-phone"
                  required
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="sup-email">Email</label>
              <input
                id="sup-email"
                type="email"
                value={supEmail}
                onChange={(e) => setSupEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="sup-addr">Địa chỉ</label>
              <input
                id="sup-addr"
                value={supAddress}
                onChange={(e) => setSupAddress(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full">
              <Building2 size={16} />
              <span>Lưu nhà cung cấp</span>
            </button>
          </form>

          <div className="admin-card">
            <h3>Danh sách nhà cung cấp</h3>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nhà cung cấp</th>
                    <th>Liên hệ</th>
                    <th>Địa chỉ</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.name}</strong>
                      </td>
                      <td>
                        <div>{s.contactPerson}</div>
                        <small>{s.phone}</small>
                      </td>
                      <td>{s.address || '—'}</td>
                      <td>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => handleDeleteSupplier(s)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
