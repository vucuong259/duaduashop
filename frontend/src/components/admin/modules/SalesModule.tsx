import { Download, Eye, Pencil, Plus, Search, Store, Trash2, X } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { ordersApi, productsApi } from '../../../services/api';
import {
  Order,
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
} from '../../../types';
import { downloadCsv } from '../../../utils/exportCsv';
import { FALLBACK_IMAGE, formatCurrency, formatDate } from '../../../utils/format';
import { OrderDetailModal } from '../OrderDetailModal';
import { ProductFormModal } from '../ProductFormModal';

interface SalesModuleProps {
  products: Product[];
  onProductsChanged: () => void;
  onNotify: (message: string) => void;
}

const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: 'pending', label: 'Chờ xác nhận' },
  { value: 'confirmed', label: 'Đã xác nhận' },
  { value: 'shipping', label: 'Đang giao hàng' },
  { value: 'delivered', label: 'Đã giao' },
  { value: 'cancelled', label: 'Đã hủy' },
];

const CHANNEL_LABELS: Record<OrderChannel, string> = {
  web: 'Website',
  pos: 'POS / Quầy',
  social: 'Zalo / Social',
  landing_page: 'Landing Page',
};

export function SalesModule({ products, onProductsChanged, onNotify }: SalesModuleProps) {
  const [subTab, setSubTab] = useState<'orders' | 'catalog'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [productSearch, setProductSearch] = useState('');
  const [productCategory, setProductCategory] = useState('all');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // POS Quick Order Modal state
  const [posOpen, setPosOpen] = useState(false);
  const [posChannel, setPosChannel] = useState<'pos' | 'social' | 'landing_page'>('pos');
  const [posPayment, setPosPayment] = useState<'cash' | 'bank_transfer' | 'cod'>('cash');
  const [posPaid, setPosPaid] = useState(true);
  const [posDelivered, setPosDelivered] = useState(true);
  const [posName, setPosName] = useState('Khách mua trực tiếp');
  const [posPhone, setPosPhone] = useState('0900000000');
  const [posEmail, setPosEmail] = useState('pos@duaduashop.vn');
  const [posAddress, setPosAddress] = useState('Tại cửa hàng DuaDuaShop');
  const [posProductId, setPosProductId] = useState('');
  const [posQty, setPosQty] = useState('1');
  const [posCoupon, setPosCoupon] = useState('');
  const [posSaving, setPosSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await ordersApi.allOrders();
      setOrders(res.orders);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tải được đơn hàng.');
    } finally {
      setLoadingOrders(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (products.length > 0 && !posProductId) {
      const available = products.find((p) => p.stock > 0) || products[0];
      setPosProductId(available.id);
    }
  }, [products, posProductId]);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))),
    [products]
  );

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
      const matchSearch =
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        o.shipping.fullName.toLowerCase().includes(q) ||
        o.shipping.phone.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = productCategory === 'all' || p.category === productCategory;
      const matchSearch =
        !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, productSearch, productCategory]);

  async function handleUpdateOrderStatus(orderId: string, status: OrderStatus) {
    try {
      const res = await ordersApi.updateStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      setSelectedOrder((prev) => (prev && prev.id === orderId ? res.order : prev));
      if (status === 'cancelled') {
        onProductsChanged();
      }
      onNotify(`Đã cập nhật trạng thái đơn ${res.order.orderCode}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không cập nhật được trạng thái.');
    }
  }

  async function handlePaymentToggle(orderId: string, paymentStatus: PaymentStatus) {
    try {
      const res = await ordersApi.updatePayment(orderId, paymentStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      onNotify(
        paymentStatus === 'paid'
          ? `Đã xác nhận thu tiền đơn ${res.order.orderCode} & ghi sổ kế toán!`
          : `Đã cập nhật trạng thái thanh toán đơn ${res.order.orderCode}.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không cập nhật được thanh toán.');
    }
  }

  async function handleCreatePosOrder(e: FormEvent) {
    e.preventDefault();
    setPosSaving(true);
    try {
      const res = await ordersApi.createPos({
        customerEmail: posEmail,
        shipping: {
          fullName: posName,
          phone: posPhone,
          address: posAddress,
          city: 'TP. Hồ Chí Minh',
        },
        channel: posChannel,
        paymentMethod: posPayment as PaymentMethod,
        paymentStatus: posPaid ? 'paid' : 'unpaid',
        markDelivered: posDelivered,
        couponCode: posCoupon.trim() || undefined,
        items: [{ productId: posProductId, quantity: Number(posQty) }],
      });
      setOrders((prev) => [res.order, ...prev]);
      onProductsChanged();
      setPosOpen(false);
      setPosCoupon('');
      onNotify(`Đã tạo đơn POS ${res.order.orderCode} (${formatCurrency(res.order.total)}).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không tạo được đơn POS.');
    } finally {
      setPosSaving(false);
    }
  }

  async function handleDeleteProduct(product: Product) {
    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm "${product.name}"?`)) return;
    try {
      await productsApi.remove(product.id);
      onProductsChanged();
      onNotify(`Đã xóa "${product.name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể xóa sản phẩm.');
    }
  }

  function handleExportOrdersCsv() {
    downloadCsv(
      `duaduashop-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Mã đơn', 'Kênh', 'Khách hàng', 'SĐT', 'Email', 'Thanh toán', 'TT Thanh toán', 'Giảm giá', 'Tổng tiền', 'Trạng thái', 'Ngày tạo'],
      filteredOrders.map((o) => [
        o.orderCode,
        CHANNEL_LABELS[o.channel || 'web'],
        o.shipping.fullName,
        o.shipping.phone,
        o.customerEmail,
        o.paymentMethod,
        o.paymentStatus || 'unpaid',
        o.discountAmount || 0,
        o.total,
        o.status,
        o.createdAt,
      ])
    );
  }

  return (
    <div className="admin-section">
      <div className="section-header">
        <div>
          <h2>Quản lý bán hàng &amp; POS</h2>
          <p className="muted-text">
            Quản lý đơn hàng đa kênh (Website, Quầy POS, Social), thu tiền và bảng giá sản phẩm
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setPosOpen(true)}>
            <Store size={15} />
            <span>Tạo đơn tại quầy (POS)</span>
          </button>
          <div className="tab-pills" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={subTab === 'orders' ? 'active' : ''}
              onClick={() => setSubTab('orders')}
            >
              Đơn bán hàng ({orders.length})
            </button>
            <button
              type="button"
              className={subTab === 'catalog' ? 'active' : ''}
              onClick={() => setSubTab('catalog')}
            >
              Bảng giá &amp; Sản phẩm ({products.length})
            </button>
          </div>
        </div>
      </div>

      {subTab === 'orders' ? (
        <div className="admin-card">
          <div className="admin-filter-bar">
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Tìm mã đơn, tên, SĐT, email..."
              />
            </div>
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value as OrderStatus | 'all')}
            >
              <option value="all">Tất cả trạng thái</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportOrdersCsv}>
              <Download size={14} />
              <span>Xuất CSV</span>
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadOrders}>
              Làm mới
            </button>
          </div>

          {loadingOrders ? (
            <p className="page-status">Đang tải đơn hàng...</p>
          ) : filteredOrders.length === 0 ? (
            <p className="page-status">Không có đơn hàng phù hợp.</p>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã đơn / Kênh</th>
                    <th>Khách hàng</th>
                    <th>Tổng tiền</th>
                    <th>Thanh toán</th>
                    <th>Trạng thái</th>
                    <th>Chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <strong>{order.orderCode}</strong>
                        <div>
                          <small>{CHANNEL_LABELS[order.channel || 'web']}</small>
                        </div>
                        <div>
                          <small>{formatDate(order.createdAt)}</small>
                        </div>
                      </td>
                      <td>
                        <div>{order.shipping.fullName}</div>
                        <small>{order.shipping.phone}</small>
                      </td>
                      <td>
                        <strong>{formatCurrency(order.total)}</strong>
                        {order.discountAmount ? (
                          <div>
                            <small style={{ color: 'var(--success)' }}>
                              -{formatCurrency(order.discountAmount)} ({order.couponCode})
                            </small>
                          </div>
                        ) : null}
                      </td>
                      <td>
                        <select
                          value={order.paymentStatus || 'unpaid'}
                          onChange={(e) =>
                            handlePaymentToggle(order.id, e.target.value as PaymentStatus)
                          }
                        >
                          <option value="unpaid">Chưa thu</option>
                          <option value="paid">Đã thu tiền</option>
                          <option value="refunded">Hoàn tiền</option>
                        </select>
                      </td>
                      <td>
                        <select
                          value={order.status}
                          disabled={order.status === 'cancelled'}
                          onChange={(e) =>
                            handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                          }
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st.value} value={st.value}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Xem chi tiết"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-filter-bar">
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Tìm tên sản phẩm..."
              />
            </div>
            <select
              value={productCategory}
              onChange={(e) => setProductCategory(e.target.value)}
            >
              <option value="all">Tất cả danh mục</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
            >
              <Plus size={15} />
              <span>Thêm sản phẩm</span>
            </button>
          </div>

          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Danh mục</th>
                  <th>Giá bán</th>
                  <th>Tồn kho</th>
                  <th>Nổi bật</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="table-product-cell">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_IMAGE;
                          }}
                        />
                        <div>
                          <strong>{p.name}</strong>
                          <small>{p.slug}</small>
                        </div>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td>
                      <div>{formatCurrency(p.price)}</div>
                      {p.originalPrice && (
                        <small className="price-original">
                          {formatCurrency(p.originalPrice)}
                        </small>
                      )}
                    </td>
                    <td>
                      <span className={`stock-pill ${p.stock > 5 ? 'in-stock' : 'out-stock'}`}>
                        {p.stock}
                      </span>
                    </td>
                    <td>{p.featured ? 'Có' : '—'}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          title="Chỉnh sửa"
                          onClick={() => {
                            setEditingProduct(p);
                            setProductModalOpen(true);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          title="Xóa"
                          onClick={() => handleDeleteProduct(p)}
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
        </div>
      )}

      {posOpen && (
        <div className="modal-backdrop" onClick={() => setPosOpen(false)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setPosOpen(false)}
              aria-label="Đóng"
            >
              <X size={20} />
            </button>

            <h2>Tạo đơn bán hàng nhanh (POS / Đa kênh)</h2>
            <form onSubmit={handleCreatePosOrder}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="pos-channel">Kênh bán hàng</label>
                  <select
                    id="pos-channel"
                    value={posChannel}
                    onChange={(e) =>
                      setPosChannel(e.target.value as 'pos' | 'social' | 'landing_page')
                    }
                  >
                    <option value="pos">Tại quầy (POS)</option>
                    <option value="social">Zalo / Facebook / Hotline</option>
                    <option value="landing_page">Landing Page</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="pos-pay">Hình thức thanh toán</label>
                  <select
                    id="pos-pay"
                    value={posPayment}
                    onChange={(e) =>
                      setPosPayment(e.target.value as 'cash' | 'bank_transfer' | 'cod')
                    }
                  >
                    <option value="cash">Tiền mặt tại quầy</option>
                    <option value="bank_transfer">Chuyển khoản / QR</option>
                    <option value="cod">Thu hộ (COD)</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="pos-name">Tên khách hàng</label>
                  <input
                    id="pos-name"
                    required
                    value={posName}
                    onChange={(e) => setPosName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="pos-phone">Số điện thoại</label>
                  <input
                    id="pos-phone"
                    required
                    value={posPhone}
                    onChange={(e) => setPosPhone(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="pos-email">Email</label>
                  <input
                    id="pos-email"
                    type="email"
                    required
                    value={posEmail}
                    onChange={(e) => setPosEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="pos-addr">Địa chỉ</label>
                <input
                  id="pos-addr"
                  required
                  value={posAddress}
                  onChange={(e) => setPosAddress(e.target.value)}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="pos-prod">Sản phẩm</label>
                  <select
                    id="pos-prod"
                    value={posProductId}
                    onChange={(e) => setPosProductId(e.target.value)}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id} disabled={p.stock === 0}>
                        {p.name} — {formatCurrency(p.price)} (Tồn: {p.stock})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="pos-qty">Số lượng</label>
                  <input
                    id="pos-qty"
                    type="number"
                    min={1}
                    required
                    value={posQty}
                    onChange={(e) => setPosQty(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="pos-coupon">Mã giảm giá (nếu có)</label>
                  <input
                    id="pos-coupon"
                    value={posCoupon}
                    onChange={(e) => setPosCoupon(e.target.value.toUpperCase())}
                    placeholder="DUADUA30"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <label className="checkbox-inline" style={{ marginBottom: 0 }}>
                  <input
                    type="checkbox"
                    checked={posPaid}
                    onChange={(e) => setPosPaid(e.target.checked)}
                  />
                  <span>Đã thu tiền (tự ghi vào Kế toán)</span>
                </label>
                <label className="checkbox-inline" style={{ marginBottom: 0 }}>
                  <input
                    type="checkbox"
                    checked={posDelivered}
                    onChange={(e) => setPosDelivered(e.target.checked)}
                  />
                  <span>Khách nhận hàng ngay (trạng thái Đã giao)</span>
                </label>
              </div>

              <div className="modal-actions-end">
                <button type="button" className="btn btn-secondary" onClick={() => setPosOpen(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={posSaving}>
                  {posSaving ? 'Đang tạo đơn...' : 'Xác nhận xuất đơn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ProductFormModal
        open={productModalOpen}
        editingProduct={editingProduct}
        onClose={() => setProductModalOpen(false)}
        onSaved={(msg) => {
          onProductsChanged();
          onNotify(msg);
        }}
      />

      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusChange={handleUpdateOrderStatus}
      />
    </div>
  );
}
