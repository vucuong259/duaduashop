import crypto from 'node:crypto';
import { NextFunction, Request, Response, Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest, optionalAuth, requireAdmin, requireAuth } from '../middleware/auth';
import { OrderItemSubdoc, OrderModel, serializeOrder } from '../models/Order';
import { ProductModel } from '../models/Product';
import { OrderStatus } from '../types';

const router = Router();

const FREE_SHIPPING_THRESHOLD = 1000000;
const STANDARD_SHIPPING_FEE = 30000;

const createOrderSchema = z.object({
  customerEmail: z.string().trim().email('Email liên hệ không hợp lệ'),
  shipping: z.object({
    fullName: z.string().trim().min(2, 'Vui lòng nhập họ tên người nhận'),
    phone: z.string().trim().min(9, 'Số điện thoại không hợp lệ'),
    address: z.string().trim().min(5, 'Vui lòng nhập địa chỉ giao hàng'),
    city: z.string().trim().min(2, 'Vui lòng nhập tỉnh/thành phố'),
    note: z.string().trim().optional(),
  }),
  paymentMethod: z.enum(['cod', 'bank_transfer']).default('cod'),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive('Số lượng phải lớn hơn 0'),
      })
    )
    .min(1, 'Giỏ hàng không được trống'),
});

const updateStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'shipping', 'delivered', 'cancelled']),
});

async function rollbackStockDeductions(deducted: { productId: string; quantity: number }[]): Promise<void> {
  await Promise.all(
    deducted.map(({ productId, quantity }) =>
      ProductModel.findByIdAndUpdate(productId, { $inc: { stock: quantity } })
    )
  );
}

router.post('/', optionalAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const deducted: { productId: string; quantity: number }[] = [];

  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Thông tin đặt hàng không hợp lệ.' });
      return;
    }

    const { customerEmail, shipping, paymentMethod, items } = parsed.data;
    const aggregatedQuantities = new Map<string, number>();
    for (const item of items) {
      aggregatedQuantities.set(
        item.productId,
        (aggregatedQuantities.get(item.productId) || 0) + item.quantity
      );
    }

    const orderItems: OrderItemSubdoc[] = [];
    let subtotal = 0;

    for (const [productId, quantity] of aggregatedQuantities.entries()) {
      if (!mongoose.isValidObjectId(productId)) {
        await rollbackStockDeductions(deducted);
        res.status(404).json({ message: `Sản phẩm (${productId}) không tồn tại.` });
        return;
      }

      // Atomically decrement stock only if enough stock exists
      const updatedProduct = await ProductModel.findOneAndUpdate(
        { _id: productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        await rollbackStockDeductions(deducted);
        const existingProduct = await ProductModel.findById(productId);
        if (!existingProduct) {
          res.status(404).json({ message: `Sản phẩm (${productId}) không tồn tại.` });
          return;
        }
        res.status(409).json({
          message: `Sản phẩm "${existingProduct.name}" chỉ còn ${existingProduct.stock} sản phẩm trong kho.`,
        });
        return;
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

    const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const total = subtotal + shippingFee;
    const shortCode = crypto.randomBytes(3).toString('hex').toUpperCase();

    const createdOrder = await OrderModel.create({
      orderCode: `VS-${shortCode}`,
      userId: req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined,
      customerEmail,
      shipping,
      paymentMethod,
      items: orderItems,
      subtotal,
      shippingFee,
      total,
      status: 'pending',
    });

    res.status(201).json({ order: serializeOrder(createdOrder) });
  } catch (err) {
    if (deducted.length > 0) {
      await rollbackStockDeductions(deducted).catch(() => undefined);
    }
    next(err);
  }
});

router.get('/my', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const orders = await OrderModel.find({ userId: req.user?.userId }).sort({ createdAt: -1 });
    res.json({ orders: orders.map(serializeOrder) });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await OrderModel.find().sort({ createdAt: -1 });
    res.json({ orders: orders.map(serializeOrder) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
      return;
    }

    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: 'Trạng thái đơn hàng không hợp lệ.' });
      return;
    }

    const nextStatus: OrderStatus = parsed.data.status;

    if (nextStatus === 'cancelled') {
      // Atomic transition prevents double stock restoration on concurrent cancel requests
      const cancelledOrder = await OrderModel.findOneAndUpdate(
        { _id: id, status: { $ne: 'cancelled' } },
        { status: 'cancelled' },
        { new: true }
      );

      if (!cancelledOrder) {
        const existing = await OrderModel.findById(id);
        if (!existing) {
          res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
          return;
        }
        res.json({ order: serializeOrder(existing) });
        return;
      }

      await Promise.all(
        cancelledOrder.items.map((item) =>
          ProductModel.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } })
        )
      );

      res.json({ order: serializeOrder(cancelledOrder) });
      return;
    }

    const updatedOrder = await OrderModel.findOneAndUpdate(
      { _id: id, status: { $ne: 'cancelled' } },
      { status: nextStatus },
      { new: true }
    );

    if (!updatedOrder) {
      const existing = await OrderModel.findById(id);
      if (!existing) {
        res.status(404).json({ message: 'Không tìm thấy đơn hàng.' });
        return;
      }
      res.status(409).json({ message: 'Không thể khôi phục đơn hàng đã hủy.' });
      return;
    }

    res.json({ order: serializeOrder(updatedOrder) });
  } catch (err) {
    next(err);
  }
});

export default router;
