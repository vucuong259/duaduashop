import mongoose from 'mongoose';
import { ConflictException, Injectable, NotFoundException } from '../../core';
import { FinanceEntryModel } from '../../models/FinanceEntry';
import { OrderModel, serializeOrder } from '../../models/Order';
import { ProductModel, serializeProduct } from '../../models/Product';
import { toPublicUser, UserModel } from '../../models/User';
import { UserRole } from '../../types';

@Injectable()
export class AdminService {
  async getStats() {
    const [
      totalProducts,
      totalUsers,
      totalOrders,
      lowStockDocs,
      recentOrderDocs,
      statusGroups,
      revenueAgg,
      channelAgg,
      topProductsAgg,
      financeAgg,
    ] = await Promise.all([
      ProductModel.countDocuments(),
      UserModel.countDocuments(),
      OrderModel.countDocuments(),
      ProductModel.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(8),
      OrderModel.find().sort({ createdAt: -1 }).limit(5),
      OrderModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      OrderModel.aggregate<{ _id: null; activeRevenue: number; deliveredRevenue: number }>([
        {
          $group: {
            _id: null,
            activeRevenue: {
              $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$total', 0] },
            },
            deliveredRevenue: {
              $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$total', 0] },
            },
          },
        },
      ]),
      OrderModel.aggregate<{ _id: string; count: number; revenue: number }>([
        { $match: { status: { $ne: 'cancelled' } } },
        {
          $group: {
            _id: { $ifNull: ['$channel', 'web'] },
            count: { $sum: 1 },
            revenue: { $sum: '$total' },
          },
        },
        { $sort: { revenue: -1 } },
      ]),
      OrderModel.aggregate<{
        _id: mongoose.Types.ObjectId;
        productName: string;
        unitsSold: number;
        revenue: number;
      }>([
        { $match: { status: { $ne: 'cancelled' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.productId',
            productName: { $first: '$items.productName' },
            unitsSold: { $sum: '$items.quantity' },
            revenue: { $sum: { $multiply: ['$items.unitPrice', '$items.quantity'] } },
          },
        },
        { $sort: { unitsSold: -1 } },
        { $limit: 5 },
      ]),
      FinanceEntryModel.aggregate<{ _id: string; total: number }>([
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
    ]);

    const ordersByStatus: Record<string, number> = {
      pending: 0,
      confirmed: 0,
      shipping: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const group of statusGroups) {
      ordersByStatus[group._id] = group.count;
    }

    const rev = revenueAgg[0] || { activeRevenue: 0, deliveredRevenue: 0 };

    let totalIncome = 0;
    let totalExpense = 0;
    for (const row of financeAgg) {
      if (row._id === 'income') totalIncome = row.total;
      else if (row._id === 'expense') totalExpense = row.total;
    }

    return {
      totalProducts,
      totalUsers,
      totalOrders,
      pendingOrders: ordersByStatus.pending,
      activeRevenue: rev.activeRevenue,
      deliveredRevenue: rev.deliveredRevenue,
      ordersByStatus,
      lowStockProducts: lowStockDocs.map(serializeProduct),
      recentOrders: recentOrderDocs.map(serializeOrder),
      revenueByChannel: channelAgg.map((c) => ({
        channel: c._id,
        count: c.count,
        revenue: c.revenue,
      })),
      topProducts: topProductsAgg.map((p) => ({
        productId: p._id.toString(),
        productName: p.productName,
        unitsSold: p.unitsSold,
        revenue: p.revenue,
      })),
      financeSummary: {
        totalIncome,
        totalExpense,
        netProfit: totalIncome - totalExpense,
      },
    };
  }

  async listUsers() {
    const [users, orderStats] = await Promise.all([
      UserModel.find().sort({ createdAt: -1 }),
      OrderModel.aggregate<{ _id: mongoose.Types.ObjectId; orderCount: number; totalSpent: number }>([
        { $match: { userId: { $exists: true, $ne: null }, status: { $ne: 'cancelled' } } },
        {
          $group: {
            _id: '$userId',
            orderCount: { $sum: 1 },
            totalSpent: { $sum: '$total' },
          },
        },
      ]),
    ]);

    const statsByUser = new Map<string, { orderCount: number; totalSpent: number }>();
    for (const row of orderStats) {
      statsByUser.set(row._id.toString(), {
        orderCount: row.orderCount,
        totalSpent: row.totalSpent,
      });
    }

    return users.map((u) => {
      const pub = toPublicUser(u);
      const st = statsByUser.get(pub.id) || { orderCount: 0, totalSpent: 0 };
      return {
        ...pub,
        orderCount: st.orderCount,
        totalSpent: st.totalSpent,
      };
    });
  }

  async updateUserRole(targetUserId: string, role: UserRole, currentUserId?: string) {
    if (!mongoose.isValidObjectId(targetUserId)) {
      throw new NotFoundException('Không tìm thấy người dùng.');
    }

    if (currentUserId === targetUserId && role !== 'admin') {
      throw new ConflictException('Không thể tự hạ quyền tài khoản quản trị đang đăng nhập.');
    }

    const updated = await UserModel.findByIdAndUpdate(targetUserId, { role }, { new: true });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy người dùng.');
    }

    return toPublicUser(updated);
  }
}
