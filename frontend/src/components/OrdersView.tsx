import { Package, Truck, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ordersApi } from '../services/api';
import { Order, OrderStatus } from '../types';
import { FALLBACK_IMAGE, formatCurrency, formatDate } from '../utils/format';

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao hàng',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
};

const SHIPMENT_STATUS_LABELS: Record<string, string> = {
  ready: 'Chờ lấy hàng',
  picked_up: 'Đã lấy hàng',
  in_transit: 'Đang giao tới bạn',
  delivered: 'Giao thành công',
  returned: 'Hoàn trả',
};

export function OrdersView({ onOrderCancelled }: { onOrderCancelled?: () => void }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMyOrders = useCallback(() => {
    setLoading(true);
    ordersApi
      .myOrders()
      .then((res) => setOrders(res.orders))
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tải được đơn hàng.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadMyOrders();
  }, [loadMyOrders]);

  async function handleCancelOrder(order: Order) {
    if (!window.confirm(`Bạn muốn hủy đơn hàng ${order.orderCode}?`)) return;
    try {
      const res = await ordersApi.cancelMyOrder(order.id);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, ...res.order } : o)));
      onOrderCancelled?.();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Không thể hủy đơn hàng.');
    }
  }

  if (loading) {
    return <div className="page-status">Đang tải lịch sử đơn hàng...</div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  if (orders.length === 0) {
    return (
      <div className="empty-card">
        <Package size={44} />
        <h3>Bạn chưa có đơn hàng nào</h3>
        <p>Hãy khám phá cửa hàng và đặt đơn hàng đầu tiên của bạn.</p>
      </div>
    );
  }

  return (
    <section className="section">
      <div className="section-header">
        <h2>Đơn hàng của tôi ({orders.length})</h2>
      </div>

      <div className="orders-list">
        {orders.map((order) => (
          <article key={order.id} className="order-card">
            <div className="order-card-header">
              <div>
                <strong>{order.orderCode}</strong>
                <span className="order-date">{formatDate(order.createdAt)}</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className={`status-badge status-${order.status}`}>
                  {STATUS_LABELS[order.status]}
                </span>
                {order.status === 'pending' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleCancelOrder(order)}
                  >
                    <XCircle size={14} />
                    <span>Hủy đơn</span>
                  </button>
                )}
              </div>
            </div>

            {order.shipment && (
              <div className="order-tracking-bar">
                <Truck size={15} />
                <span>
                  Vận chuyển: <strong>{order.shipment.carrier}</strong> • Mã vận đơn{' '}
                  <code>{order.shipment.trackingCode}</code> —{' '}
                  <strong>{SHIPMENT_STATUS_LABELS[order.shipment.status] || order.shipment.status}</strong>
                </span>
              </div>
            )}

            <div className="order-items-grid">
              {order.items.map((item) => (
                <div key={item.productId} className="order-line">
                  <img
                    src={item.productImage}
                    alt={item.productName}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                  />
                  <div>
                    <p className="order-item-name">{item.productName}</p>
                    <p className="order-item-meta">
                      {formatCurrency(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="order-card-footer">
              <span>
                Giao tới: {order.shipping.fullName} — {order.shipping.address},{' '}
                {order.shipping.city}
                {order.discountAmount ? ` • Mã ${order.couponCode} (-${formatCurrency(order.discountAmount)})` : ''}
              </span>
              <strong className="order-total">Tổng: {formatCurrency(order.total)}</strong>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
