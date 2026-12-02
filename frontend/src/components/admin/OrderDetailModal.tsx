import { X } from 'lucide-react';
import { Order, OrderStatus } from '../../types';
import { FALLBACK_IMAGE, formatCurrency, formatDate } from '../../utils/format';

interface OrderDetailModalProps {
  order: Order | null;
  onClose: () => void;
  onStatusChange: (orderId: string, status: OrderStatus) => void;
}

const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: 'pending', label: 'Chờ xác nhận' },
  { value: 'confirmed', label: 'Đã xác nhận' },
  { value: 'shipping', label: 'Đang giao hàng' },
  { value: 'delivered', label: 'Đã giao' },
  { value: 'cancelled', label: 'Đã hủy' },
];

export function OrderDetailModal({ order, onClose, onStatusChange }: OrderDetailModalProps) {
  if (!order) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
          <X size={20} />
        </button>

        <div className="order-detail-header">
          <div>
            <h2>Chi tiết đơn hàng {order.orderCode}</h2>
            <p className="muted-text">Ngày đặt: {formatDate(order.createdAt)}</p>
          </div>
          <div className="order-detail-status">
            <label htmlFor="detail-status-select">Trạng thái:</label>
            <select
              id="detail-status-select"
              value={order.status}
              disabled={order.status === 'cancelled'}
              onChange={(e) => onStatusChange(order.id, e.target.value as OrderStatus)}
            >
              {ORDER_STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="order-detail-grid">
          <div className="admin-subcard">
            <h4>Thông tin nhận hàng</h4>
            <p>
              <strong>Người nhận:</strong> {order.shipping.fullName}
            </p>
            <p>
              <strong>Email:</strong> {order.customerEmail}
            </p>
            <p>
              <strong>Số điện thoại:</strong> {order.shipping.phone}
            </p>
            <p>
              <strong>Địa chỉ:</strong> {order.shipping.address}, {order.shipping.city}
            </p>
            {order.shipping.note && (
              <p>
                <strong>Ghi chú:</strong> {order.shipping.note}
              </p>
            )}
            <p>
              <strong>Thanh toán:</strong>{' '}
              {order.paymentMethod === 'cod'
                ? 'Thanh toán khi nhận hàng (COD)'
                : 'Chuyển khoản ngân hàng'}
            </p>
          </div>

          <div className="admin-subcard">
            <h4>Tổng quan thanh toán</h4>
            <div className="summary-row">
              <span>Tạm tính</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Phí vận chuyển</span>
              <span>{order.shippingFee === 0 ? 'Miễn phí' : formatCurrency(order.shippingFee)}</span>
            </div>
            <div className="summary-row summary-total">
              <span>Tổng cộng</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>

        <div className="admin-subcard" style={{ marginTop: '1rem' }}>
          <h4>Danh sách sản phẩm ({order.items.length})</h4>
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
                    {formatCurrency(item.unitPrice)} × {item.quantity} ={' '}
                    <strong>{formatCurrency(item.unitPrice * item.quantity)}</strong>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
