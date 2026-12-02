import { NextFunction, Request, Response, Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AuthenticatedRequest, requireAdmin, requireAuth } from '../middleware/auth';
import { OrderModel, serializeOrder } from '../models/Order';
import { ProductModel, serializeProduct } from '../models/Product';
import { toPublicUser, UserModel } from '../models/User';

const router = Router();

router.use(requireAuth, requireAdmin);

const updateRoleSchema = z.object({
  role: z.enum(['customer', 'admin']),
});

router.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [
      totalProducts,
      totalUsers,
      totalOrders,
      lowStockDocs,
      recentOrderDocs,
      statusGroups,
      revenueAgg,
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

    res.json({
      stats: {
        totalProducts,
        totalUsers,
        totalOrders,
        pendingOrders: ordersByStatus.pending,
        activeRevenue: rev.activeRevenue,
        deliveredRevenue: rev.deliveredRevenue,
        ordersByStatus,
        lowStockProducts: lowStockDocs.map(serializeProduct),
        recentOrders: recentOrderDocs.map(serializeOrder),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (_req: Request, res: Response, next: NextFunction) => {
  try {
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

    res.json({
      users: users.map((u) => {
        const pub = toPublicUser(u);
        const st = statsByUser.get(pub.id) || { orderCount: 0, totalSpent: 0 };
        return {
          ...pub,
          orderCount: st.orderCount,
          totalSpent: st.totalSpent,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/role', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: 'Không tìm thấy người dùng.' });
      return;
    }

    const parsed = updateRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: 'Vai trò không hợp lệ.' });
      return;
    }

    if (req.user?.userId === id && parsed.data.role !== 'admin') {
      res.status(409).json({ message: 'Không thể tự hạ quyền tài khoản quản trị đang đăng nhập.' });
      return;
    }

    const updated = await UserModel.findByIdAndUpdate(
      id,
      { role: parsed.data.role },
      { new: true }
    );

    if (!updated) {
      res.status(404).json({ message: 'Không tìm thấy người dùng.' });
      return;
    }

    res.json({ user: toPublicUser(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
