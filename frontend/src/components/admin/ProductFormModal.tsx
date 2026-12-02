import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { productsApi } from '../../services/api';
import { Product } from '../../types';
import { FALLBACK_IMAGE } from '../../utils/format';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80';

export function ProductFormModal({
  open,
  editingProduct,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Điện tử');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [imageUrl, setImageUrl] = useState(DEFAULT_IMAGE);
  const [description, setDescription] = useState('');
  const [featured, setFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setPrice(String(editingProduct.price));
      setOriginalPrice(editingProduct.originalPrice ? String(editingProduct.originalPrice) : '');
      setStock(String(editingProduct.stock));
      setImageUrl(editingProduct.imageUrl);
      setDescription(editingProduct.description);
      setFeatured(editingProduct.featured);
    } else {
      setName('');
      setCategory('Điện tử');
      setPrice('');
      setOriginalPrice('');
      setStock('10');
      setImageUrl(DEFAULT_IMAGE);
      setDescription('');
      setFeatured(false);
    }
  }, [open, editingProduct]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const parsedOriginal = originalPrice.trim() ? Number(originalPrice) : undefined;

    try {
      if (editingProduct) {
        await productsApi.update(editingProduct.id, {
          name,
          category,
          price: Number(price),
          originalPrice: parsedOriginal ?? null,
          stock: Number(stock),
          imageUrl,
          description,
          featured,
        });
        onSaved(`Đã cập nhật sản phẩm "${name}".`);
      } else {
        await productsApi.create({
          name,
          category,
          price: Number(price),
          originalPrice: parsedOriginal,
          stock: Number(stock),
          imageUrl,
          description,
          featured,
        });
        onSaved(`Đã thêm sản phẩm "${name}".`);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu sản phẩm.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
          <X size={20} />
        </button>

        <h2>{editingProduct ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="admin-product-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="prod-name">Tên sản phẩm</label>
              <input
                id="prod-name"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Chuột không dây Ergonomic"
              />
            </div>
            <div className="form-group">
              <label htmlFor="prod-category">Danh mục</label>
              <input
                id="prod-category"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="prod-price">Giá bán (VNĐ)</label>
              <input
                id="prod-price"
                type="number"
                min={1000}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="450000"
              />
            </div>
            <div className="form-group">
              <label htmlFor="prod-orig-price">Giá gốc (tùy chọn)</label>
              <input
                id="prod-orig-price"
                type="number"
                min={1000}
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder="550000"
              />
            </div>
            <div className="form-group">
              <label htmlFor="prod-stock">Tồn kho</label>
              <input
                id="prod-stock"
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
              />
            </div>
          </div>

          <div className="form-image-preview-row">
            <div className="form-group" style={{ flex: 1 }}>
              <label htmlFor="prod-image">URL hình ảnh</label>
              <input
                id="prod-image"
                type="url"
                required
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>
            <img
              src={imageUrl || FALLBACK_IMAGE}
              alt="Xem trước"
              className="admin-img-preview"
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="prod-desc">Mô tả sản phẩm</label>
            <textarea
              id="prod-desc"
              rows={3}
              minLength={10}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả chi tiết về sản phẩm..."
            />
          </div>

          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            <span>Đánh dấu là sản phẩm nổi bật</span>
          </label>

          <div className="modal-actions-end">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving
                ? 'Đang lưu...'
                : editingProduct
                  ? 'Lưu thay đổi'
                  : 'Tạo sản phẩm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
