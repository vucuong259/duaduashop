import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD, useCart } from '../context/CartContext';
import { FALLBACK_IMAGE, formatCurrency } from '../utils/format';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

export function CartDrawer({ open, onClose, onCheckout }: CartDrawerProps) {
  const { items, subtotal, shippingFee, total, updateQuantity, removeItem } = useCart();

  if (!open) return null;

  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progressPercent = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Giỏ hàng">
        <div className="drawer-header">
          <h3>Giỏ hàng của bạn</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng giỏ hàng">
            <X size={20} />
          </button>
        </div>

        {items.length > 0 && (
          <div className="shipping-banner">
            <p>
              {remainingForFreeShip === 0
                ? 'Bạn đã được miễn phí vận chuyển!'
                : `Mua thêm ${formatCurrency(remainingForFreeShip)} để được miễn phí vận chuyển`}
            </p>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        )}

        <div className="drawer-body">
          {items.length === 0 ? (
            <div className="empty-state">
              <ShoppingBag size={42} />
              <p>Giỏ hàng đang trống</p>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Tiếp tục mua sắm
              </button>
            </div>
          ) : (
            <ul className="cart-list">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="cart-item">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="cart-item-img"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                  />
                  <div className="cart-item-info">
                    <h4>{product.name}</h4>
                    <p className="cart-item-price">{formatCurrency(product.price)}</p>
                    <div className="cart-item-controls">
                      <div className="qty-control qty-sm">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          aria-label="Giảm"
                        >
                          <Minus size={13} />
                        </button>
                        <span>{quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          disabled={quantity >= product.stock}
                          aria-label="Tăng"
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => removeItem(product.id)}
                        aria-label="Xóa sản phẩm"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <div className="summary-row">
              <span>Tạm tính</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Phí vận chuyển</span>
              <span>{shippingFee === 0 ? 'Miễn phí' : formatCurrency(shippingFee)}</span>
            </div>
            <div className="summary-row summary-total">
              <span>Tổng cộng</span>
              <span>{formatCurrency(total)}</span>
            </div>

            <button type="button" className="btn btn-primary btn-full" onClick={onCheckout}>
              <span>Tiến hành đặt hàng</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
