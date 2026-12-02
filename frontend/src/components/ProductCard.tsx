import { ShoppingCart, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { Product } from '../types';
import { FALLBACK_IMAGE, formatCurrency } from '../utils/format';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onAddedToCart: (productName: string) => void;
}

export function ProductCard({ product, onSelect, onAddedToCart }: ProductCardProps) {
  const { addItem } = useCart();

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <article className="product-card">
      <button
        type="button"
        className="product-thumb-btn"
        onClick={() => onSelect(product)}
        aria-label={`Xem chi tiết ${product.name}`}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          className="product-thumb"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
        />
        {discountPercent > 0 && <span className="badge-discount">-{discountPercent}%</span>}
        {product.stock === 0 && <span className="badge-soldout">Hết hàng</span>}
      </button>

      <div className="product-body">
        <div className="product-meta">
          <span className="product-category">{product.category}</span>
          <span className="product-rating">
            <Star size={13} fill="currentColor" />
            {product.rating.toFixed(1)} ({product.reviewCount})
          </span>
        </div>

        <button type="button" className="product-title-btn" onClick={() => onSelect(product)}>
          {product.name}
        </button>

        <p className="product-desc">{product.description}</p>

        <div className="product-footer">
          <div className="price-group">
            <span className="price-current">{formatCurrency(product.price)}</span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="price-original">{formatCurrency(product.originalPrice)}</span>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={product.stock === 0}
            onClick={() => {
              addItem(product, 1);
              onAddedToCart(product.name);
            }}
          >
            <ShoppingCart size={15} />
            <span>{product.stock === 0 ? 'Hết' : 'Thêm'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
