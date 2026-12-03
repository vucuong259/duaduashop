import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { ConflictException, Injectable, NotFoundException } from '../../core';
import { OrderModel } from '../../models/Order';
import { serializeShipment, ShipmentModel } from '../../models/Shipment';
import { FinanceService } from '../finance/finance.service';
import { CreateShipmentDto, UpdateShipmentStatusDto } from './shipping.dto';

@Injectable()
export class ShippingService {
  constructor(private readonly financeService: FinanceService) {}

  async getOverview() {
    const [shipments, unshippedOrders] = await Promise.all([
      ShipmentModel.find().sort({ createdAt: -1 }),
      OrderModel.find({ status: { $in: ['pending', 'confirmed'] } }).sort({ createdAt: -1 }),
    ]);

    const shippedOrderIds = new Set(shipments.map((s) => s.orderId.toString()));
    const pendingOrders = unshippedOrders
      .filter((o) => !shippedOrderIds.has(o._id.toString()))
      .map((o) => ({
        id: o._id.toString(),
        orderCode: o.orderCode,
        customerName: o.shipping.fullName,
        phone: o.shipping.phone,
        address: `${o.shipping.address}, ${o.shipping.city}`,
        total: o.total,
        paymentMethod: o.paymentMethod,
      }));

    return {
      shipments: shipments.map(serializeShipment),
      pendingOrders,
    };
  }

  async createShipment(dto: CreateShipmentDto) {
    if (!mongoose.isValidObjectId(dto.orderId)) {
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    }

    const order = await OrderModel.findById(dto.orderId);
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    }
    if (order.status === 'cancelled') {
      throw new ConflictException('Không thể tạo vận đơn cho đơn hàng đã hủy.');
    }

    const existing = await ShipmentModel.exists({ orderId: order._id });
    if (existing) {
      throw new ConflictException(`Đơn ${order.orderCode} đã có vận đơn.`);
    }

    const trackingCode = `SHIP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const created = await ShipmentModel.create({
      trackingCode,
      orderId: order._id,
      orderCode: order.orderCode,
      carrier: dto.carrier,
      recipientName: order.shipping.fullName,
      recipientPhone: order.shipping.phone,
      address: `${order.shipping.address}, ${order.shipping.city}`,
      shippingFee: order.shippingFee,
      codAmount: order.paymentMethod === 'cod' ? order.total : 0,
      status: 'ready',
      note: dto.note,
    });

    if (order.status === 'pending') {
      order.status = 'confirmed';
      await order.save();
    }

    return serializeShipment(created);
  }

  async updateStatus(id: string, dto: UpdateShipmentStatusDto) {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy vận đơn.');
    }

    const update: Record<string, unknown> = { status: dto.status };
    if (dto.note !== undefined) update.note = dto.note;

    const updated = await ShipmentModel.findByIdAndUpdate(id, update, { new: true });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy vận đơn.');
    }

    const order = await OrderModel.findById(updated.orderId);
    if (order && order.status !== 'cancelled') {
      if (dto.status === 'picked_up' || dto.status === 'in_transit') {
        order.status = 'shipping';
        await order.save();
      } else if (dto.status === 'delivered') {
        order.status = 'delivered';
        await order.save();
        await this.financeService.recordAutomatedEntry({
          type: 'income',
          category: 'Bán hàng',
          amount: order.total,
          description: `Doanh thu đơn hàng ${order.orderCode} (${order.shipping.fullName})`,
          referenceKey: `order:${order._id.toString()}`,
          orderId: order._id as mongoose.Types.ObjectId,
        });
      }
    }

    return serializeShipment(updated);
  }
}
