import { MessageSquare, Minus, Plus, ShoppingCart, Star, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { reviewsApi } from '../services/api';
import { Product, ProductReview } from '../types';
import { FALLBACK_IMAGE, formatCurrency, formatDate } from '../utils/format';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddedToCart: (productName: string) => void;
  onReviewSubmitted?: () => void;
}

export function ProductModal({
  product,
  onClose,
  onAddedToCart,
  onReviewSubmitted,
}: ProductModalProps) {
  const { user } = useAuth();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setQuantity(1);
    setReviewError(null);
    setLoadingReviews(true);
    reviewsApi
      .listByProduct(product.id)
      .then((res) => setReviews(res.reviews))
      .catch(() => setReviews([]))
      .finally(() => setLoadingReviews(false));
  }, [product]);

  if (!product) return null;

  const maxStock = Math.max(1, product.stock);

  async function handleSubmitReview(e: FormEvent) {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    setReviewError(null);
    try {
      const res = await reviewsApi.create(product.id, { rating, comment });
      setReviews((prev) => [res.review, ...prev]);
      setComment('');
      setRating(5);
      onReviewSubmitted?.();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Không gửi được đánh giá.');
    } finally {
      setSubmittingReview(false);
    }
  }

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

        <div className="reviews-section">
          <h3>
            <MessageSquare size={17} style={{ verticalAlign: 'text-bottom' }} /> Đánh giá từ khách
            hàng ({reviews.length})
          </h3>

          {user ? (
            <form onSubmit={handleSubmitReview} className="review-form">
              {reviewError && <div className="alert alert-error">{reviewError}</div>}
              <div className="review-form-top">
                <div className="star-picker">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`star-btn ${star <= rating ? 'active' : ''}`}
                      onClick={() => setRating(star)}
                      aria-label={`${star} sao`}
                    >
                      <Star size={16} fill={star <= rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
                <input
                  required
                  minLength={5}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Chia sẻ cảm nhận của bạn về sản phẩm..."
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={submittingReview}
                >
                  {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
                </button>
              </div>
            </form>
          ) : (
            <p className="muted-text" style={{ marginBottom: '0.75rem' }}>
              Đăng nhập để viết đánh giá sản phẩm.
            </p>
          )}

          {loadingReviews ? (
            <p className="muted-text">Đang tải đánh giá...</p>
          ) : reviews.length === 0 ? (
            <p className="muted-text">Chưa có đánh giá nào cho sản phẩm này.</p>
          ) : (
            <ul className="review-list">
              {reviews.map((rev) => (
                <li key={rev.id} className="review-item">
                  <div className="review-item-header">
                    <strong>{rev.authorName}</strong>
                    <span className="product-rating">
                      <Star size={13} fill="currentColor" /> {rev.rating}/5
                    </span>
                    <small className="muted-text">{formatDate(rev.createdAt)}</small>
                  </div>
                  <p>{rev.comment}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
