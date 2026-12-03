import crypto from 'node:crypto';
import mongoose, { SortOrder } from 'mongoose';
import { BadRequestException, Injectable, NotFoundException } from '../../core';
import { CategoryModel } from '../../models/Category';
import { ProductModel, serializeProduct } from '../../models/Product';
import { Product } from '../../types';
import { CreateProductDto, ProductQueryDto, UpdateProductDto } from './products.dto';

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

@Injectable()
export class ProductsService {
  private async resolveCategory(
    categoryId?: string,
    categoryName?: string
  ): Promise<{ categoryId: mongoose.Types.ObjectId; category: string }> {
    if (categoryId) {
      if (!mongoose.isValidObjectId(categoryId)) {
        throw new NotFoundException('Danh mục sản phẩm không tồn tại.');
      }
      const cat = await CategoryModel.findById(categoryId);
      if (!cat) {
        throw new NotFoundException('Danh mục sản phẩm không tồn tại.');
      }
      return { categoryId: cat._id as mongoose.Types.ObjectId, category: cat.name };
    }

    if (categoryName?.trim()) {
      const trimmed = categoryName.trim();
      let cat = await CategoryModel.findOne({
        name: new RegExp(`^${escapeRegex(trimmed)}$`, 'i'),
      });
      if (!cat) {
        cat = await CategoryModel.create({
          name: trimmed,
          slug: `${slugify(trimmed)}-${crypto.randomBytes(2).toString('hex')}`,
          active: true,
        });
      }
      return { categoryId: cat._id as mongoose.Types.ObjectId, category: cat.name };
    }

    throw new BadRequestException('Vui lòng chọn danh mục sản phẩm.');
  }

  async getCategories(): Promise<string[]> {
    const activeCats = await CategoryModel.find({ active: true }).sort({ name: 1 });
    if (activeCats.length > 0) {
      return activeCats.map((c) => c.name);
    }
    return ProductModel.distinct('category');
  }

  async list(query: ProductQueryDto): Promise<Product[]> {
    const filter: Record<string, unknown> = {};

    if (query.categoryId && mongoose.isValidObjectId(query.categoryId)) {
      filter.categoryId = new mongoose.Types.ObjectId(query.categoryId);
    } else if (query.category?.trim() && query.category !== 'all') {
      filter.category = new RegExp(`^${escapeRegex(query.category.trim())}$`, 'i');
    }

    if (query.search?.trim()) {
      const pattern = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ name: pattern }, { description: pattern }, { category: pattern }];
    }

    if (query.featured === 'true') {
      filter.featured = true;
    }

    let sortOption: Record<string, SortOrder> = { createdAt: -1 };
    if (query.sort === 'price_asc') sortOption = { price: 1 };
    else if (query.sort === 'price_desc') sortOption = { price: -1 };
    else if (query.sort === 'rating') sortOption = { rating: -1 };

    const docs = await ProductModel.find(filter).sort(sortOption);
    return docs.map(serializeProduct);
  }

  async getByIdOrSlug(idOrSlug: string): Promise<Product> {
    const product = mongoose.isValidObjectId(idOrSlug)
      ? await ProductModel.findOne({ $or: [{ _id: idOrSlug }, { slug: idOrSlug }] })
      : await ProductModel.findOne({ slug: idOrSlug });

    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm.');
    }
    return serializeProduct(product);
  }

  async create(dto: CreateProductDto): Promise<Product> {
    const resolvedCategory = await this.resolveCategory(dto.categoryId, dto.category);
    const created = await ProductModel.create({
      name: dto.name,
      slug: `${slugify(dto.name)}-${crypto.randomBytes(2).toString('hex')}`,
      description: dto.description,
      price: dto.price,
      originalPrice: dto.originalPrice,
      categoryId: resolvedCategory.categoryId,
      category: resolvedCategory.category,
      imageUrl: dto.imageUrl,
      stock: dto.stock,
      rating: 5.0,
      reviewCount: 0,
      featured: dto.featured ?? false,
    });
    return serializeProduct(created);
  }

  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy sản phẩm.');
    }

    const { originalPrice, categoryId, category, ...rest } = dto;
    const setFields: Record<string, unknown> = { ...rest };

    if (categoryId || category) {
      const resolved = await this.resolveCategory(categoryId, category);
      setFields.categoryId = resolved.categoryId;
      setFields.category = resolved.category;
    }

    const updateQuery: Record<string, unknown> = { $set: setFields };
    if (originalPrice === null) {
      updateQuery.$unset = { originalPrice: 1 };
    } else if (originalPrice !== undefined) {
      setFields.originalPrice = originalPrice;
    }

    const updated = await ProductModel.findByIdAndUpdate(id, updateQuery, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      throw new NotFoundException('Không tìm thấy sản phẩm.');
    }
    return serializeProduct(updated);
  }

  async remove(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy sản phẩm.');
    }
    const deleted = await ProductModel.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy sản phẩm.');
    }
  }
}
