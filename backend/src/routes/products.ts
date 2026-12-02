import crypto from 'node:crypto';
import { NextFunction, Request, Response, Router } from 'express';
import mongoose, { SortOrder } from 'mongoose';
import { z } from 'zod';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { ProductModel, serializeProduct } from '../models/Product';

const router = Router();

const productSchema = z.object({
  name: z.string().trim().min(2, 'Tên sản phẩm phải có ít nhất 2 ký tự'),
  description: z.string().trim().min(10, 'Mô tả phải có ít nhất 10 ký tự'),
  price: z.number().positive('Giá sản phẩm phải lớn hơn 0'),
  originalPrice: z.number().positive().optional(),
  category: z.string().trim().min(1, 'Danh mục không được để trống'),
  imageUrl: z.string().trim().url('URL hình ảnh không hợp lệ'),
  stock: z.number().int().min(0, 'Số lượng tồn kho không hợp lệ'),
  featured: z.boolean().optional(),
});

const updateProductSchema = productSchema.partial().extend({
  originalPrice: z.number().positive().nullable().optional(),
});

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/categories', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await ProductModel.distinct('category');
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, category, sort, featured } = req.query;
    const filter: Record<string, unknown> = {};

    if (typeof category === 'string' && category.trim() && category !== 'all') {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
    }

    if (typeof search === 'string' && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: pattern }, { description: pattern }, { category: pattern }];
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    let sortOption: Record<string, SortOrder> = { createdAt: -1 };
    if (sort === 'price_asc') {
      sortOption = { price: 1 };
    } else if (sort === 'price_desc') {
      sortOption = { price: -1 };
    } else if (sort === 'rating') {
      sortOption = { rating: -1 };
    }

    const docs = await ProductModel.find(filter).sort(sortOption);
    const products = docs.map(serializeProduct);
    res.json({ products, total: products.length });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const product = mongoose.isValidObjectId(id)
      ? await ProductModel.findOne({ $or: [{ _id: id }, { slug: id }] })
      : await ProductModel.findOne({ slug: id });

    if (!product) {
      res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
      return;
    }

    res.json({ product: serializeProduct(product) });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Dữ liệu sản phẩm không hợp lệ.' });
      return;
    }

    const data = parsed.data;
    const created = await ProductModel.create({
      name: data.name,
      slug: `${slugify(data.name)}-${crypto.randomBytes(2).toString('hex')}`,
      description: data.description,
      price: data.price,
      originalPrice: data.originalPrice,
      category: data.category,
      imageUrl: data.imageUrl,
      stock: data.stock,
      rating: 5.0,
      reviewCount: 0,
      featured: data.featured ?? false,
    });

    res.status(201).json({ product: serializeProduct(created) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
      return;
    }

    const parsed = updateProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Dữ liệu cập nhật không hợp lệ.' });
      return;
    }

    const { originalPrice, ...rest } = parsed.data;
    const updateQuery: Record<string, unknown> = { $set: rest };
    if (originalPrice === null) {
      updateQuery.$unset = { originalPrice: 1 };
    } else if (originalPrice !== undefined) {
      (updateQuery.$set as Record<string, unknown>).originalPrice = originalPrice;
    }

    const updated = await ProductModel.findByIdAndUpdate(id, updateQuery, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
      return;
    }

    res.json({ product: serializeProduct(updated) });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
      return;
    }

    const deleted = await ProductModel.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
      return;
    }

    res.json({ message: 'Đã xóa sản phẩm thành công.' });
  } catch (err) {
    next(err);
  }
});

export default router;
