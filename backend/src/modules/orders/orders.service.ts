import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '../../core';
import { CustomerProfileModel } from '../../models/CustomerProfile';
import { OrderDocument, OrderItemSubdoc, OrderModel, serializeOrder } from '../../models/Order';
import { ProductModel } from '../../models/Product';
import { ShipmentModel } from '../../models/Shipment';
import { StockMovementModel } from '../../models/StockMovement';
import { Order, OrderStatus, PaymentStatus } from '../../types';
import { CouponsService } from '../coupons/coupons.service';
import { FinanceService } from '../finance/finance.service';
import { CreateOrderDto, CreatePosOrderDto } from './orders.dto';

const FREE_SHIPPING_THRESHOLD = 1000000;
const STANDARD_SHIPPING_FEE = 30000;

@Injectable()
export class OrdersService {
  constructor(
    private readonly financeService: FinanceService,
    private readonly couponsService: CouponsService
  ) {}

  private async rollbackStockDeductions(
    deducted: { productId: string; quantity: number }[]
  ): Promise<void> {
    await Promise.all(
      deducted.map(({ productId, quantity }) =>
        ProductModel.findByIdAndUpdate(productId, { $inc: { stock: quantity } })
      )
    );
  }

  private async restoreStockForCancelledOrder(cancelledOrder: OrderDocument, actor: string): Promise<void> {
    await Promise.all(
      cancelledOrder.items.map(async (item) => {
        const restored = await ProductModel.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: item.quantity } },
          { new: true }
        );
        if (restored) {
          await StockMovementModel.create({
            productId: restored._id,
            productName: restored.name,
            type: 'order_cancel',
            quantityChange: item.quantity,
            stockAfter: restored.stock,
            orderId: cancelledOrder._id as mongoose.Types.ObjectId,
            referenceCode: cancelledOrder.orderCode,
            note: `Hoàn kho do hủy đơn ${cancelledOrder.orderCode}`,
            createdBy: actor,
          });
        }
      })
    );
  }

  async createOrder(
    dto: CreateOrderDto,
    userId?: string,
    options?: { paymentStatus?: PaymentStatus; status?: OrderStatus }
  ): Promise<Order> {
    const deducted: { productId: string; quantity: number }[] = [];
    let consumedCouponCode: string | undefined;

    try {
      const aggregatedQuantities = new Map<string, number>();
      for (const item of dto.items) {
        aggregatedQuantities.set(
          item.productId,
          (aggregatedQuantities.get(item.productId) || 0) + item.quantity
        );
      }

      const orderItems: OrderItemSubdoc[] = [];
      let subtotal = 0;

      for (const [productId, quantity] of aggregatedQuantities.entries()) {
        if (!mongoose.isValidObjectId(productId)) {
          throw new NotFoundException(`Sản phẩm (${productId}) không tồn tại.`);
        }

        const updatedProduct = await ProductModel.findOneAndUpdate(
          { _id: productId, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { new: true }
        );

        if (!updatedProduct) {
          const existingProduct = await ProductModel.findById(productId);
          if (!existingProduct) {
            throw new NotFoundException(`Sản phẩm (${productId}) không tồn tại.`);
          }
          throw new ConflictException(
            `Sản phẩm "${existingProduct.name}" chỉ còn ${existingProduct.stock} sản phẩm trong kho.`
          );
        }

        deducted.push({ productId, quantity });
        orderItems.push({
          productId: updatedProduct._id as mongoose.Types.ObjectId,
          productName: updatedProduct.name,
          productImage: updatedProduct.imageUrl,
          unitPrice: updatedProduct.price,
          quantity,
        });
        subtotal += updatedProduct.price * quantity;
      }

      let discountAmount = 0;
      let consumedCouponId: mongoose.Types.ObjectId | undefined;
      if (dto.couponCode?.trim()) {
        const applied = await this.couponsService.consumeCoupon(dto.couponCode, subtotal);
        consumedCouponCode = applied.code;
        consumedCouponId = applied.couponId;
        discountAmount = applied.discountAmount;
      }

      const customerProfile = await CustomerProfileModel.findOneAndUpdate(
        { email: dto.customerEmail.toLowerCase() },
        {
          $setOnInsert: { email: dto.customerEmail.toLowerCase() },
          $set: {
            name: dto.shipping.fullName,
            phone: dto.shipping.phone,
            ...(userId ? { userId: new mongoose.Types.ObjectId(userId) } : {}),
          },
        },
        { new: true, upsert: true }
      );

      const discountedSubtotal = Math.max(0, subtotal - discountAmount);
      const shippingFee =
        dto.channel === 'pos' || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
          ? 0
          : STANDARD_SHIPPING_FEE;
      const total = discountedSubtotal + shippingFee;
      const shortCode = crypto.randomBytes(3).toString('hex').toUpperCase();

      const status = options?.status || 'pending';
      const paymentStatus = options?.paymentStatus || 'unpaid';

      const createdOrder = await OrderModel.create({
        orderCode: `DD-${shortCode}`,
        userId: userId ? new mongoose.Types.ObjectId(userId) : undefined,
        customerProfileId: customerProfile._id,
        customerEmail: dto.customerEmail,
        shipping: dto.shipping,
        channel: dto.channel || 'web',
        paymentMethod: dto.paymentMethod,
        paymentStatus,
        couponId: consumedCouponId,
        couponCode: consumedCouponCode,
        discountAmount,
        items: orderItems,
        subtotal,
        shippingFee,
        total,
        status,
      });

      await Promise.all(
        orderItems.map(async (item) => {
          const currentProduct = await ProductModel.findById(item.productId);
          return StockMovementModel.create({
            productId: item.productId,
            productName: item.productName,
            type: 'order_sale',
            quantityChange: -item.quantity,
            stockAfter: currentProduct?.stock ?? 0,
            orderId: createdOrder._id as mongoose.Types.ObjectId,
            referenceCode: createdOrder.orderCode,
            note: `Xuất bán (${createdOrder.channel.toUpperCase()}) theo đơn ${createdOrder.orderCode}`,
            createdBy: dto.customerEmail,
          });
        })
      );

      if (paymentStatus === 'paid' || status === 'delivered') {
        await this.financeService.recordAutomatedEntry({
          type: 'income',
          category: 'Bán hàng',
          amount: createdOrder.total,
          description: `Doanh thu đơn ${createdOrder.orderCode} (${createdOrder.channel.toUpperCase()} - ${createdOrder.shipping.fullName})`,
          referenceKey: `order:${createdOrder._id.toString()}`,
          orderId: createdOrder._id as mongoose.Types.ObjectId,
        });
      }

      return serializeOrder(createdOrder);
    } catch (err) {
      if (consumedCouponCode) {
        await this.couponsService.rollbackCouponUsage(consumedCouponCode).catch(() => undefined);
      }
      if (deducted.length > 0) {
        await this.rollbackStockDeductions(deducted).catch(() => undefined);
      }
      throw err;
    }
  }

  async createPosOrder(dto: CreatePosOrderDto): Promise<Order> {
    return this.createOrder(dto, undefined, {
      paymentStatus: dto.paymentStatus,
      status: dto.markDelivered ? 'delivered' : 'confirmed',
    });
  }

  async listUserOrders(userId?: string) {
    const orders = await OrderModel.find({ userId }).sort({ createdAt: -1 });
    const orderIds = orders.map((o) => o._id);
    const shipments = await ShipmentModel.find({ orderId: { $in: orderIds } });
    const shipmentMap = new Map(shipments.map((s) => [s.orderId.toString(), s]));

    return orders.map((o) => {
      const serialized = serializeOrder(o);
      const ship = shipmentMap.get(serialized.id);
      return {
        ...serialized,
        shipment: ship
          ? {
              trackingCode: ship.trackingCode,
              carrier: ship.carrier,
              status: ship.status,
              updatedAt: ship.updatedAt.toISOString(),
            }
          : undefined,
      };
    });
  }

  async cancelMyOrder(orderId: string, userId?: string): Promise<Order> {
    if (!mongoose.isValidObjectId(orderId)) {
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    }

    const order = await OrderModel.findById(orderId);
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    }
    if (!order.userId || order.userId.toString() !== userId) {
      throw new ForbiddenException('Bạn không có quyền hủy đơn hàng này.');
    }
    if (order.status !== 'pending') {
      throw new ConflictException('Chỉ có thể hủy đơn khi đang ở trạng thái Chờ xác nhận.');
    }

    const cancelled = await OrderModel.findOneAndUpdate(
      { _id: orderId, status: 'pending' },
      { status: 'cancelled' },
      { new: true }
    );
    if (!cancelled) {
      throw new ConflictException('Đơn hàng đã chuyển trạng thái, không thể hủy.');
    }

    await this.restoreStockForCancelledOrder(cancelled, 'Khách hàng');
    return serializeOrder(cancelled);
  }

  async listAllOrders(): Promise<Order[]> {
    const orders = await OrderModel.find().sort({ createdAt: -1 });
    return orders.map(serializeOrder);
  }

  async updateStatus(id: string, nextStatus: OrderStatus): Promise<Order> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    }

    if (nextStatus === 'cancelled') {
      const cancelledOrder = await OrderModel.findOneAndUpdate(
        { _id: id, status: { $ne: 'cancelled' } },
        { status: 'cancelled' },
        { new: true }
      );

      if (!cancelledOrder) {
        const existing = await OrderModel.findById(id);
        if (!existing) {
          throw new NotFoundException('Không tìm thấy đơn hàng.');
        }
        return serializeOrder(existing);
      }

      await this.restoreStockForCancelledOrder(cancelledOrder, 'Admin');
      return serializeOrder(cancelledOrder);
    }

    const updateFields: Record<string, unknown> = { status: nextStatus };
    if (nextStatus === 'delivered') {
      updateFields.paymentStatus = 'paid';
    }

    const updatedOrder = await OrderModel.findOneAndUpdate(
      { _id: id, status: { $ne: 'cancelled' } },
      updateFields,
      { new: true }
    );

    if (!updatedOrder) {
      const existing = await OrderModel.findById(id);
      if (!existing) {
        throw new NotFoundException('Không tìm thấy đơn hàng.');
      }
      throw new ConflictException('Không thể khôi phục đơn hàng đã hủy.');
    }

    if (nextStatus === 'delivered') {
      await this.financeService.recordAutomatedEntry({
        type: 'income',
        category: 'Bán hàng',
        amount: updatedOrder.total,
        description: `Doanh thu đơn hàng ${updatedOrder.orderCode} (${updatedOrder.shipping.fullName})`,
        referenceKey: `order:${updatedOrder._id.toString()}`,
        orderId: updatedOrder._id as mongoose.Types.ObjectId,
      });
    }

    return serializeOrder(updatedOrder);
  }

  async updatePaymentStatus(id: string, paymentStatus: PaymentStatus): Promise<Order> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    }

    const updated = await OrderModel.findByIdAndUpdate(
      id,
      { paymentStatus },
      { new: true }
    );
    if (!updated) {
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    }

    if (paymentStatus === 'paid') {
      await this.financeService.recordAutomatedEntry({
        type: 'income',
        category: 'Bán hàng',
        amount: updated.total,
        description: `Thu tiền đơn hàng ${updated.orderCode} (${updated.shipping.fullName})`,
        referenceKey: `order:${updated._id.toString()}`,
        orderId: updated._id as mongoose.Types.ObjectId,
      });
    }

    return serializeOrder(updated);
  }
}
