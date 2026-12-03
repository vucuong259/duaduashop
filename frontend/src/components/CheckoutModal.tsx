import { CheckCircle2, Tag, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE, useCart } from '../context/CartContext';
import { couponsApi, ordersApi } from '../services/api';
import { Order } from '../types';
import { formatCurrency } from '../utils/format';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  onOrderSuccess: (order: Order) => void;
}

export function CheckoutModal({ open, onClose, onOrderSuccess }: CheckoutModalProps) {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();

  const [customerEmail, setCustomerEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('TP. Hồ Chí Minh');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bank_transfer'>('cod');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(
    null
  );
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerEmail(user.email);
      setFullName(user.name);
    }
  }, [user]);

  useEffect(() => {
    if (!open) {
      setError(null);
      setCompletedOrder(null);
      setCouponMessage(null);
    }
  }, [open]);

  if (!open) return null;

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const effectiveShippingFee =
    items.length === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const finalTotal = discountedSubtotal + effectiveShippingFee;

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    setCouponMessage(null);
    try {
      const res = await couponsApi.validate(couponInput.trim(), subtotal);
      setAppliedCoupon({ code: res.coupon.code, discountAmount: res.discountAmount });
      setCouponMessage(`Áp dụng thành công mã ${res.coupon.code} (-${formatCurrency(res.discountAmount)})`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMessage(err instanceof Error ? err.message : 'Mã giảm giá không hợp lệ.');
    } finally {
      setCheckingCoupon(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await ordersApi.create({
        customerEmail,
        shipping: { fullName, phone, address, city, note },
        channel: 'web',
        paymentMethod,
        couponCode: appliedCoupon?.code,
        items: items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      });
      clearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      setCompletedOrder(res.order);
      onOrderSuccess(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đặt hàng thất bại.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
          <X size={20} />
        </button>

        {completedOrder ? (
          <div className="order-success-box">
            <CheckCircle2 size={54} className="success-icon" />
            <h2>Đặt hàng thành công!</h2>
            <p>
              Mã đơn hàng của bạn là <strong>{completedOrder.orderCode}</strong>
            </p>
            <div className="success-summary">
              <div className="summary-row">
                <span>Người nhận</span>
                <span>{completedOrder.shipping.fullName}</span>
              </div>
              <div className="summary-row">
                <span>Địa chỉ</span>
                <span>
                  {completedOrder.shipping.address}, {completedOrder.shipping.city}
                </span>
              </div>
              {completedOrder.discountAmount ? (
                <div className="summary-row">
                  <span>Giảm giá ({completedOrder.couponCode})</span>
                  <span>-{formatCurrency(completedOrder.discountAmount)}</span>
                </div>
              ) : null}
              <div className="summary-row">
                <span>Phương thức</span>
                <span>
                  {completedOrder.paymentMethod === 'cod'
                    ? 'Thanh toán khi nhận hàng (COD)'
                    : 'Chuyển khoản ngân hàng'}
                </span>
              </div>
              <div className="summary-row summary-total">
                <span>Tổng thanh toán</span>
                <span>{formatCurrency(completedOrder.total)}</span>
              </div>
            </div>

            {completedOrder.paymentMethod === 'bank_transfer' && (
              <div className="bank-transfer-box">
                <strong>Thông tin chuyển khoản nhanh</strong>
                <p>Ngân hàng: <strong>MB Bank</strong> • STK: <strong>090123456789</strong></p>
                <p>Chủ TK: <strong>DUADUASHOP</strong></p>
                <p>
                  Nội dung CK: <code>{completedOrder.orderCode}</code> • Số tiền:{' '}
                  <strong>{formatCurrency(completedOrder.total)}</strong>
                </p>
              </div>
            )}

            <button type="button" className="btn btn-primary" onClick={onClose}>
              Tiếp tục mua sắm
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="checkout-grid">
            <div>
              <h2>Thông tin giao hàng</h2>
              {error && <div className="alert alert-error">{error}</div>}

              <div className="form-group">
                <label htmlFor="checkout-name">Họ và tên</label>
                <input
                  id="checkout-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="checkout-email">Email</label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="email@example.com"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="checkout-phone">Số điện thoại</label>
                  <input
                    id="checkout-phone"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0901234567"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="checkout-address">Địa chỉ nhận hàng</label>
                  <input
                    id="checkout-address"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="123 Lê Lợi, Quận 1"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="checkout-city">Tỉnh / Thành phố</label>
                  <input
                    id="checkout-city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="checkout-note">Ghi chú (tùy chọn)</label>
                <textarea
                  id="checkout-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Giao giờ hành chính..."
                />
              </div>

              <div className="form-group">
                <label>Phương thức thanh toán</label>
                <div className="radio-group">
                  <label className={`radio-card ${paymentMethod === 'cod' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                    />
                    <span>Thanh toán khi nhận hàng (COD)</span>
                  </label>
                  <label
                    className={`radio-card ${paymentMethod === 'bank_transfer' ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'bank_transfer'}
                      onChange={() => setPaymentMethod('bank_transfer')}
                    />
                    <span>Chuyển khoản ngân hàng</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="checkout-summary">
              <h3>Đơn hàng ({items.length} sản phẩm)</h3>
              <ul className="checkout-items">
                {items.map(({ product, quantity }) => (
                  <li key={product.id}>
                    <div>
                      <span className="checkout-item-name">{product.name}</span>
                      <span className="checkout-item-qty">x{quantity}</span>
                    </div>
                    <span>{formatCurrency(product.price * quantity)}</span>
                  </li>
                ))}
              </ul>

              <div className="coupon-box">
                <div className="coupon-input-row">
                  <Tag size={15} />
                  <input
                    placeholder="Mã giảm giá (VD: DUADUA30)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={checkingCoupon || !couponInput.trim()}
                    onClick={handleApplyCoupon}
                  >
                    {checkingCoupon ? '...' : 'Áp dụng'}
                  </button>
                </div>
                {couponMessage && (
                  <small
                    style={{
                      color: appliedCoupon ? 'var(--success)' : 'var(--danger)',
                      display: 'block',
                      marginTop: '0.35rem',
                    }}
                  >
                    {couponMessage}
                  </small>
                )}
              </div>

              <div className="checkout-totals">
                <div className="summary-row">
                  <span>Tạm tính</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {appliedCoupon && (
                  <div className="summary-row" style={{ color: 'var(--success)' }}>
                    <span>Giảm giá ({appliedCoupon.code})</span>
                    <span>-{formatCurrency(appliedCoupon.discountAmount)}</span>
                  </div>
                )}
                <div className="summary-row">
                  <span>Phí vận chuyển</span>
                  <span>
                    {effectiveShippingFee === 0 ? 'Miễn phí' : formatCurrency(effectiveShippingFee)}
                  </span>
                </div>
                <div className="summary-row summary-total">
                  <span>Tổng cộng</span>
                  <span>{formatCurrency(finalTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={submitting || items.length === 0}
              >
                {submitting ? 'Đang xử lý...' : 'Xác nhận đặt hàng'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
