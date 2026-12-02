import { Minus, Plus, ShoppingCart, Star, X } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { Product } from '../types';
import { FALLBACK_IMAGE, formatCurrency } from '../utils/format';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddedToCart: (productName: string) => void;
}

export function ProductModal({ product, onClose, onAddedToCart }: ProductModalProps) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const maxStock = Math.max(1, product.stock);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
          <X size={20} />
        </button>

        <div className="product-detail-grid">
          <div className="product-detail-img-wrap">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="product-detail-img"
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
            />
          </div>

          <div className="product-detail-info">
            <span className="product-category">{product.category}</span>
            <h2>{product.name}</h2>

            <div className="detail-rating-row">
              <span className="product-rating">
                <Star size={15} fill="currentColor" />
                {product.rating.toFixed(1)} ({product.reviewCount} đánh giá)
              </span>
              <span className={`stock-pill ${product.stock > 0 ? 'in-stock' : 'out-stock'}`}>
                {product.stock > 0 ? `Còn ${product.stock} sản phẩm` : 'Tạm hết hàng'}
              </span>
            </div>

            <div className="detail-price-row">
              <span className="detail-price">{formatCurrency(product.price)}</span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="price-original">{formatCurrency(product.originalPrice)}</span>
              )}
            </div>

            <p className="detail-description">{product.description}</p>

            {product.stock > 0 && (
              <div className="detail-actions">
                <div className="qty-control">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Giảm số lượng"
                  >
                    <Minus size={15} />
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                    aria-label="Tăng số lượng"
                  >
                    <Plus size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() => {
                    addItem(product, quantity);
                    onAddedToCart(product.name);
                    onClose();
                  }}
                >
                  <ShoppingCart size={17} />
                  <span>Thêm vào giỏ hàng</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
