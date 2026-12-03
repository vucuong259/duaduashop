import mongoose from 'mongoose';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '../../core';
import { CouponData, CouponDocument, CouponModel, serializeCoupon } from '../../models/Coupon';
import { CreateCouponDto, UpdateCouponDto } from './coupons.dto';

@Injectable()
export class CouponsService {
  private computeDiscount(coupon: CouponDocument, subtotal: number): number {
    if (!coupon.active) {
      throw new BadRequestException(`Mã "${coupon.code}" hiện đang tạm ngưng.`);
    }
    if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException(`Mã "${coupon.code}" đã hết hạn sử dụng.`);
    }
    if (coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException(`Mã "${coupon.code}" đã hết lượt sử dụng.`);
    }
    if (subtotal < coupon.minOrderValue) {
      throw new BadRequestException(
        `Đơn hàng tối thiểu ${coupon.minOrderValue.toLocaleString('vi-VN')}đ để dùng mã "${coupon.code}".`
      );
    }

    let discount =
      coupon.discountType === 'percent'
        ? Math.round((subtotal * coupon.discountValue) / 100)
        : coupon.discountValue;

    if (coupon.maxDiscount !== undefined) {
      discount = Math.min(discount, coupon.maxDiscount);
    }

    return Math.min(subtotal, Math.max(0, discount));
  }

  async validateCoupon(rawCode: string, subtotal: number) {
    const code = rawCode.trim().toUpperCase();
    const coupon = await CouponModel.findOne({ code });
    if (!coupon) {
      throw new NotFoundException(`Mã giảm giá "${code}" không tồn tại.`);
    }

    const discountAmount = this.computeDiscount(coupon, subtotal);
    return {
      valid: true,
      coupon: serializeCoupon(coupon),
      discountAmount,
    };
  }

  async consumeCoupon(
    rawCode: string,
    subtotal: number
  ): Promise<{ couponId: mongoose.Types.ObjectId; code: string; discountAmount: number }> {
    const code = rawCode.trim().toUpperCase();
    const coupon = await CouponModel.findOne({ code });
    if (!coupon) {
      throw new NotFoundException(`Mã giảm giá "${code}" không tồn tại.`);
    }

    const discountAmount = this.computeDiscount(coupon, subtotal);

    const filter: Record<string, unknown> = { _id: coupon._id, active: true };
    if (coupon.usageLimit !== undefined) {
      filter.$expr = { $lt: ['$usedCount', '$usageLimit'] };
    }

    const updated = await CouponModel.findOneAndUpdate(
      filter,
      { $inc: { usedCount: 1 } },
      { new: true }
    );
    if (!updated) {
      throw new ConflictException(`Mã "${code}" vừa hết lượt sử dụng.`);
    }

    return {
      couponId: updated._id as mongoose.Types.ObjectId,
      code: updated.code,
      discountAmount,
    };
  }

  async rollbackCouponUsage(code: string): Promise<void> {
    await CouponModel.findOneAndUpdate(
      { code, usedCount: { $gt: 0 } },
      { $inc: { usedCount: -1 } }
    );
  }

  async listAll(): Promise<CouponData[]> {
    const coupons = await CouponModel.find().sort({ createdAt: -1 });
    return coupons.map(serializeCoupon);
  }

  async create(dto: CreateCouponDto): Promise<CouponData> {
    const exists = await CouponModel.exists({ code: dto.code });
    if (exists) {
      throw new ConflictException(`Mã "${dto.code}" đã tồn tại.`);
    }
    const created = await CouponModel.create({
      ...dto,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
    });
    return serializeCoupon(created);
  }

  async update(id: string, dto: UpdateCouponDto): Promise<CouponData> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy mã giảm giá.');
    }

    const { expiresAt, ...rest } = dto;
    const setFields: Record<string, unknown> = { ...rest };
    const updateQuery: Record<string, unknown> = { $set: setFields };
    if (expiresAt === null || expiresAt === '') {
      updateQuery.$unset = { expiresAt: 1 };
    } else if (expiresAt !== undefined) {
      setFields.expiresAt = new Date(expiresAt);
    }

    const updated = await CouponModel.findByIdAndUpdate(id, updateQuery, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy mã giảm giá.');
    }
    return serializeCoupon(updated);
  }

  async remove(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy mã giảm giá.');
    }
    const deleted = await CouponModel.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy mã giảm giá.');
    }
  }
}
