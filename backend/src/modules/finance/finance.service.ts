import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Injectable, NotFoundException } from '../../core';
import {
  FinanceEntryData,
  FinanceEntryModel,
  FinanceEntryType,
  serializeFinanceEntry,
} from '../../models/FinanceEntry';
import { OrderModel } from '../../models/Order';
import { CreateFinanceEntryDto } from './finance.dto';

export interface RecordAutomatedFinanceInput {
  type: FinanceEntryType;
  category: string;
  amount: number;
  description: string;
  referenceKey?: string;
  orderId?: mongoose.Types.ObjectId;
  purchaseOrderId?: mongoose.Types.ObjectId;
  payrollId?: mongoose.Types.ObjectId;
}

@Injectable()
export class FinanceService {
  async recordAutomatedEntry(input: RecordAutomatedFinanceInput): Promise<void> {
    if (input.amount <= 0) return;

    if (input.referenceKey) {
      const exists = await FinanceEntryModel.exists({ referenceKey: input.referenceKey });
      if (exists) return;
    }

    const entryCode = `FIN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    await FinanceEntryModel.create({
      entryCode,
      type: input.type,
      category: input.category,
      amount: input.amount,
      description: input.description,
      referenceKey: input.referenceKey,
      orderId: input.orderId,
      purchaseOrderId: input.purchaseOrderId,
      payrollId: input.payrollId,
      entryDate: new Date(),
    });
  }

  async getOverview(type?: string) {
    const filter: Record<string, unknown> = {};
    if (type === 'income' || type === 'expense') {
      filter.type = type;
    }

    const [entries, categorySummary, orderMetrics] = await Promise.all([
      FinanceEntryModel.find(filter).sort({ entryDate: -1, createdAt: -1 }),
      FinanceEntryModel.aggregate<{ _id: { type: string; category: string }; total: number }>([
        { $group: { _id: { type: '$type', category: '$category' }, total: { $sum: '$amount' } } },
        { $sort: { total: -1 } },
      ]),
      OrderModel.aggregate<{ _id: null; pendingOrderValue: number }>([
        { $match: { status: { $in: ['pending', 'confirmed', 'shipping'] } } },
        { $group: { _id: null, pendingOrderValue: { $sum: '$total' } } },
      ]),
    ]);

    let totalIncome = 0;
    let totalExpense = 0;
    const breakdown = categorySummary.map((row) => {
      if (row._id.type === 'income') totalIncome += row.total;
      else totalExpense += row.total;
      return {
        type: row._id.type,
        category: row._id.category,
        total: row.total,
      };
    });

    return {
      summary: {
        totalIncome,
        totalExpense,
        netProfit: totalIncome - totalExpense,
        receivableOrders: orderMetrics[0]?.pendingOrderValue || 0,
      },
      breakdown,
      entries: entries.map(serializeFinanceEntry),
    };
  }

  async createEntry(dto: CreateFinanceEntryDto): Promise<FinanceEntryData> {
    const entryCode = `FIN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const created = await FinanceEntryModel.create({
      entryCode,
      type: dto.type,
      category: dto.category,
      amount: dto.amount,
      description: dto.description,
      entryDate: dto.entryDate ? new Date(dto.entryDate) : new Date(),
    });
    return serializeFinanceEntry(created);
  }

  async deleteEntry(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy bút toán.');
    }
    const deleted = await FinanceEntryModel.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy bút toán.');
    }
  }
}
