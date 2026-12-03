import mongoose, { Document, Schema } from 'mongoose';
import { Order, OrderChannel, OrderStatus, PaymentMethod, PaymentStatus, ShippingInfo } from '../types';

export interface OrderItemSubdoc {
  productId: mongoose.Types.ObjectId;
  productName: string;
  productImage: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderDocument extends Document {
  orderCode: string;
  userId?: mongoose.Types.ObjectId;
  customerProfileId?: mongoose.Types.ObjectId;
  customerEmail: string;
  shipping: ShippingInfo;
  channel: OrderChannel;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  couponId?: mongoose.Types.ObjectId;
  couponCode?: string;
  discountAmount: number;
  items: OrderItemSubdoc[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<OrderItemSubdoc>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    productImage: { type: String, required: true },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const shippingSchema = new Schema<ShippingInfo>(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    note: { type: String },
  },
  { _id: false }
);

const orderSchema = new Schema<OrderDocument>(
  {
    orderCode: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    customerProfileId: { type: Schema.Types.ObjectId, ref: 'CustomerProfile', index: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    shipping: { type: shippingSchema, required: true },
    channel: { type: String, enum: ['web', 'pos', 'social', 'landing_page'], default: 'web' },
    paymentMethod: { type: String, enum: ['cod', 'bank_transfer', 'cash'], default: 'cod' },
    paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },
    couponId: { type: Schema.Types.ObjectId, ref: 'Coupon', index: true },
    couponCode: { type: String, uppercase: true, trim: true },
    discountAmount: { type: Number, default: 0, min: 0 },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

export const OrderModel = mongoose.model<OrderDocument>('Order', orderSchema);

export function serializeOrder(doc: OrderDocument): Order {
  return {
    id: doc._id.toString(),
    orderCode: doc.orderCode,
    userId: doc.userId?.toString(),
    customerProfileId: doc.customerProfileId?.toString(),
    customerEmail: doc.customerEmail,
    shipping: {
      fullName: doc.shipping.fullName,
      phone: doc.shipping.phone,
      address: doc.shipping.address,
      city: doc.shipping.city,
      note: doc.shipping.note,
    },
    channel: doc.channel || 'web',
    paymentMethod: doc.paymentMethod,
    paymentStatus: doc.paymentStatus || 'unpaid',
    couponId: doc.couponId?.toString(),
    couponCode: doc.couponCode,
    discountAmount: doc.discountAmount || 0,
    items: doc.items.map((item) => ({
      productId: item.productId.toString(),
      productName: item.productName,
      productImage: item.productImage,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
    })),
    subtotal: doc.subtotal,
    shippingFee: doc.shippingFee,
    total: doc.total,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
  };
}
