import { Injectable } from '../../core';
import { CustomerProfileModel, CustomerSegment } from '../../models/CustomerProfile';
import { OrderModel } from '../../models/Order';
import { UserModel } from '../../models/User';
import { UpdateCustomerProfileDto } from './crm.dto';

function inferSegment(totalSpent: number, orderCount: number): CustomerSegment {
  if (totalSpent >= 5000000 || orderCount >= 5) return 'vip';
  if (totalSpent >= 1500000 || orderCount >= 2) return 'regular';
  return 'new';
}

@Injectable()
export class CrmService {
  async listCustomers() {
    const [users, orderAgg, profiles] = await Promise.all([
      UserModel.find({ role: 'customer' }),
      OrderModel.aggregate<{
        _id: string;
        orderCount: number;
        totalSpent: number;
        lastOrderAt: Date;
        latestName: string;
        latestPhone: string;
      }>([
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: '$customerEmail',
            orderCount: {
              $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, 1, 0] },
            },
            totalSpent: {
              $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$total', 0] },
            },
            lastOrderAt: { $max: '$createdAt' },
            latestName: { $first: '$shipping.fullName' },
            latestPhone: { $first: '$shipping.phone' },
          },
        },
      ]),
      CustomerProfileModel.find(),
    ]);

    const userMap = new Map(users.map((u) => [u.email.toLowerCase(), u]));
    const orderMap = new Map(orderAgg.map((o) => [o._id.toLowerCase(), o]));
    const profileMap = new Map(profiles.map((p) => [p.email.toLowerCase(), p]));

    const allEmails = new Set<string>([
      ...userMap.keys(),
      ...orderMap.keys(),
      ...profileMap.keys(),
    ]);

    const customers = Array.from(allEmails).map((email) => {
      const user = userMap.get(email);
      const ord = orderMap.get(email);
      const prof = profileMap.get(email);
      const orderCount = ord?.orderCount || 0;
      const totalSpent = ord?.totalSpent || 0;

      return {
        email,
        name: prof?.name || ord?.latestName || user?.name || 'Khách hàng',
        phone: prof?.phone || ord?.latestPhone || '',
        hasAccount: Boolean(user),
        orderCount,
        totalSpent,
        segment: prof?.segment || inferSegment(totalSpent, orderCount),
        tags: prof?.tags || [],
        notes: prof?.notes || '',
        lastOrderAt: ord?.lastOrderAt ? ord.lastOrderAt.toISOString() : undefined,
        lastContactAt: prof?.lastContactAt ? prof.lastContactAt.toISOString() : undefined,
      };
    });

    customers.sort((a, b) => b.totalSpent - a.totalSpent);
    return customers;
  }

  async upsertCustomerProfile(rawEmail: string, dto: UpdateCustomerProfileDto) {
    const email = decodeURIComponent(rawEmail).trim().toLowerCase();
    const update: Record<string, unknown> = {};

    if (dto.name !== undefined) update.name = dto.name;
    if (dto.phone !== undefined) update.phone = dto.phone;
    if (dto.segment !== undefined) update.segment = dto.segment;
    if (dto.tags !== undefined) update.tags = dto.tags.filter(Boolean);
    if (dto.notes !== undefined) update.notes = dto.notes;
    if (dto.markContacted) update.lastContactAt = new Date();

    const profile = await CustomerProfileModel.findOneAndUpdate(
      { email },
      { $set: update, $setOnInsert: { email } },
      { new: true, upsert: true }
    );

    return {
      email: profile.email,
      name: profile.name,
      phone: profile.phone,
      segment: profile.segment,
      tags: profile.tags,
      notes: profile.notes,
      lastContactAt: profile.lastContactAt?.toISOString(),
    };
  }
}
