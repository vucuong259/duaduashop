import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { ConflictException, Injectable, NotFoundException } from '../../core';
import { ProductModel } from '../../models/Product';
import {
  PurchaseOrderModel,
  PurchaseOrderStatus,
  serializePurchaseOrder,
} from '../../models/PurchaseOrder';
import { StockMovementModel } from '../../models/StockMovement';
import { serializeSupplier, SupplierModel } from '../../models/Supplier';
import { FinanceService } from '../finance/finance.service';
import { CreatePurchaseOrderDto, CreateSupplierDto } from './purchasing.dto';

@Injectable()
export class PurchasingService {
  constructor(private readonly financeService: FinanceService) {}

  async listSuppliers() {
    const suppliers = await SupplierModel.find().sort({ createdAt: -1 });
    return suppliers.map(serializeSupplier);
  }

  async createSupplier(dto: CreateSupplierDto) {
    const created = await SupplierModel.create({
      ...dto,
      email: dto.email || undefined,
    });
    return serializeSupplier(created);
  }

  async deleteSupplier(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy nhà cung cấp.');
    }
    const deleted = await SupplierModel.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy nhà cung cấp.');
    }
  }

  async listOrders() {
    const orders = await PurchaseOrderModel.find().sort({ createdAt: -1 });
    return orders.map(serializePurchaseOrder);
  }

  async createOrder(dto: CreatePurchaseOrderDto) {
    if (!mongoose.isValidObjectId(dto.supplierId)) {
      throw new NotFoundException('Nhà cung cấp không tồn tại.');
    }
    const supplier = await SupplierModel.findById(dto.supplierId);
    if (!supplier) {
      throw new NotFoundException('Nhà cung cấp không tồn tại.');
    }

    const poItems = [];
    let totalCost = 0;

    for (const item of dto.items) {
      if (!mongoose.isValidObjectId(item.productId)) {
        throw new NotFoundException(`Sản phẩm (${item.productId}) không tồn tại.`);
      }
      const product = await ProductModel.findById(item.productId);
      if (!product) {
        throw new NotFoundException(`Sản phẩm (${item.productId}) không tồn tại.`);
      }
      poItems.push({
        productId: product._id as mongoose.Types.ObjectId,
        productName: product.name,
        quantity: item.quantity,
        unitCost: item.unitCost,
      });
      totalCost += item.quantity * item.unitCost;
    }

    const poCode = `PO-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const created = await PurchaseOrderModel.create({
      poCode,
      supplierId: supplier._id,
      supplierName: supplier.name,
      items: poItems,
      totalCost,
      status: 'ordered',
      note: dto.note,
    });

    return serializePurchaseOrder(created);
  }

  async updateOrderStatus(id: string, nextStatus: PurchaseOrderStatus, operatorEmail?: string) {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy đơn nhập hàng.');
    }

    if (nextStatus === 'received') {
      const receivedPo = await PurchaseOrderModel.findOneAndUpdate(
        { _id: id, status: { $in: ['draft', 'ordered'] } },
        { status: 'received', receivedAt: new Date() },
        { new: true }
      );

      if (!receivedPo) {
        const existing = await PurchaseOrderModel.findById(id);
        if (!existing) {
          throw new NotFoundException('Không tìm thấy đơn nhập hàng.');
        }
        throw new ConflictException('Chỉ có thể nhận kho từ đơn nháp hoặc đã đặt hàng.');
      }

      for (const item of receivedPo.items) {
        const updatedProduct = await ProductModel.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: item.quantity } },
          { new: true }
        );
        if (updatedProduct) {
          await StockMovementModel.create({
            productId: updatedProduct._id,
            productName: updatedProduct.name,
            type: 'import',
            quantityChange: item.quantity,
            stockAfter: updatedProduct.stock,
            purchaseOrderId: receivedPo._id as mongoose.Types.ObjectId,
            referenceCode: receivedPo.poCode,
            note: `Nhập hàng từ NCC ${receivedPo.supplierName}`,
            createdBy: operatorEmail || 'Admin',
          });
        }
      }

      await this.financeService.recordAutomatedEntry({
        type: 'expense',
        category: 'Nhập hàng',
        amount: receivedPo.totalCost,
        description: `Thanh toán đơn nhập ${receivedPo.poCode} (${receivedPo.supplierName})`,
        referenceKey: `po:${receivedPo._id.toString()}`,
        purchaseOrderId: receivedPo._id as mongoose.Types.ObjectId,
      });

      return serializePurchaseOrder(receivedPo);
    }

    const updated = await PurchaseOrderModel.findOneAndUpdate(
      { _id: id, status: { $nin: ['received', 'cancelled'] } },
      { status: nextStatus },
      { new: true }
    );

    if (!updated) {
      const existing = await PurchaseOrderModel.findById(id);
      if (!existing) {
        throw new NotFoundException('Không tìm thấy đơn nhập hàng.');
      }
      throw new ConflictException('Không thể đổi trạng thái đơn đã nhập kho hoặc đã hủy.');
    }

    return serializePurchaseOrder(updated);
  }
}
