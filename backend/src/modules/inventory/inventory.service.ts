import mongoose from 'mongoose';
import { ConflictException, Injectable, NotFoundException } from '../../core';
import { ProductModel, serializeProduct } from '../../models/Product';
import { serializeStockMovement, StockMovementModel } from '../../models/StockMovement';
import { AdjustStockDto } from './inventory.dto';

@Injectable()
export class InventoryService {
  async getOverview() {
    const [products, movements] = await Promise.all([
      ProductModel.find().sort({ stock: 1, name: 1 }),
      StockMovementModel.find().sort({ createdAt: -1 }).limit(100),
    ]);

    const serializedProducts = products.map(serializeProduct);
    const totalUnits = serializedProducts.reduce((sum, p) => sum + p.stock, 0);
    const inventoryValue = serializedProducts.reduce((sum, p) => sum + p.price * p.stock, 0);
    const lowStockCount = serializedProducts.filter((p) => p.stock > 0 && p.stock <= 5).length;
    const outOfStockCount = serializedProducts.filter((p) => p.stock === 0).length;

    return {
      summary: {
        totalSkus: serializedProducts.length,
        totalUnits,
        inventoryValue,
        lowStockCount,
        outOfStockCount,
      },
      products: serializedProducts,
      movements: movements.map(serializeStockMovement),
    };
  }

  async adjustStock(dto: AdjustStockDto, operatorEmail?: string) {
    if (!mongoose.isValidObjectId(dto.productId)) {
      throw new NotFoundException('Không tìm thấy sản phẩm.');
    }

    let updatedProduct;
    let delta = dto.quantity;

    if (dto.type === 'export') {
      delta = -dto.quantity;
      updatedProduct = await ProductModel.findOneAndUpdate(
        { _id: dto.productId, stock: { $gte: dto.quantity } },
        { $inc: { stock: delta } },
        { new: true }
      );
      if (!updatedProduct) {
        const existing = await ProductModel.findById(dto.productId);
        if (!existing) {
          throw new NotFoundException('Không tìm thấy sản phẩm.');
        }
        throw new ConflictException(
          `Tồn kho "${existing.name}" chỉ còn ${existing.stock}, không thể xuất ${dto.quantity}.`
        );
      }
    } else if (dto.type === 'adjustment') {
      const existing = await ProductModel.findById(dto.productId);
      if (!existing) {
        throw new NotFoundException('Không tìm thấy sản phẩm.');
      }
      delta = dto.quantity - existing.stock;
      existing.stock = dto.quantity;
      updatedProduct = await existing.save();
    } else {
      updatedProduct = await ProductModel.findByIdAndUpdate(
        dto.productId,
        { $inc: { stock: dto.quantity } },
        { new: true }
      );
      if (!updatedProduct) {
        throw new NotFoundException('Không tìm thấy sản phẩm.');
      }
    }

    const movement = await StockMovementModel.create({
      productId: updatedProduct._id,
      productName: updatedProduct.name,
      type: dto.type,
      quantityChange: delta,
      stockAfter: updatedProduct.stock,
      note: dto.note,
      createdBy: operatorEmail || 'Admin',
    });

    return {
      product: serializeProduct(updatedProduct),
      movement: serializeStockMovement(movement),
    };
  }
}
