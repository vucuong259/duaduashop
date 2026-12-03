import mongoose, { Document, Schema } from 'mongoose';

export type ShipmentCarrier = 'GHN' | 'GHTK' | 'Viettel Post' | 'J&T Express' | 'Nội bộ';
export type ShipmentStatus = 'ready' | 'picked_up' | 'in_transit' | 'delivered' | 'returned';

export interface ShipmentData {
  id: string;
  trackingCode: string;
  orderId: string;
  orderCode: string;
  carrier: ShipmentCarrier;
  recipientName: string;
  recipientPhone: string;
  address: string;
  shippingFee: number;
  codAmount: number;
  status: ShipmentStatus;
  note?: string;
  updatedAt: string;
  createdAt: string;
}

export interface ShipmentDocument extends Document {
  trackingCode: string;
  orderId: mongoose.Types.ObjectId;
  orderCode: string;
  carrier: ShipmentCarrier;
  recipientName: string;
  recipientPhone: string;
  address: string;
  shippingFee: number;
  codAmount: number;
  status: ShipmentStatus;
  note?: string;
  updatedAt: Date;
  createdAt: Date;
}

const shipmentSchema = new Schema<ShipmentDocument>(
  {
    trackingCode: { type: String, required: true, unique: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
    orderCode: { type: String, required: true },
    carrier: {
      type: String,
      enum: ['GHN', 'GHTK', 'Viettel Post', 'J&T Express', 'Nội bộ'],
      default: 'GHN',
    },
    recipientName: { type: String, required: true },
    recipientPhone: { type: String, required: true },
    address: { type: String, required: true },
    shippingFee: { type: Number, default: 0, min: 0 },
    codAmount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['ready', 'picked_up', 'in_transit', 'delivered', 'returned'],
      default: 'ready',
    },
    note: { type: String, trim: true },
  },
  { timestamps: true }
);

export const ShipmentModel = mongoose.model<ShipmentDocument>('Shipment', shipmentSchema);

export function serializeShipment(doc: ShipmentDocument): ShipmentData {
  return {
    id: doc._id.toString(),
    trackingCode: doc.trackingCode,
    orderId: doc.orderId.toString(),
    orderCode: doc.orderCode,
    carrier: doc.carrier,
    recipientName: doc.recipientName,
    recipientPhone: doc.recipientPhone,
    address: doc.address,
    shippingFee: doc.shippingFee,
    codAmount: doc.codAmount,
    status: doc.status,
    note: doc.note,
    updatedAt: doc.updatedAt.toISOString(),
    createdAt: doc.createdAt.toISOString(),
  };
}
