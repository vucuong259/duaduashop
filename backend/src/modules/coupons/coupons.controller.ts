import { Request, Response } from 'express';
import {
  AdminGuard,
  AuthGuard,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  UseGuards,
  validateDto,
} from '../../core';
import {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
} from './coupons.dto';
import { CouponsService } from './coupons.service';

@Controller('/api/coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Post('/validate')
  async validate(req: Request, res: Response) {
    const dto = validateDto(validateCouponSchema, req.body);
    const result = await this.couponsService.validateCoupon(dto.code, dto.subtotal);
    res.json(result);
  }

  @Get('/')
  @UseGuards(AuthGuard, AdminGuard)
  async listAll(_req: Request, res: Response) {
    const coupons = await this.couponsService.listAll();
    res.json({ coupons });
  }

  @Post('/')
  @UseGuards(AuthGuard, AdminGuard)
  async create(req: Request, res: Response) {
    const dto = validateDto(createCouponSchema, req.body);
    const coupon = await this.couponsService.create(dto);
    res.status(201).json({ coupon });
  }

  @Patch('/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async update(req: Request, res: Response) {
    const dto = validateDto(updateCouponSchema, req.body);
    const coupon = await this.couponsService.update(req.params.id, dto);
    res.json({ coupon });
  }

  @Delete('/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async remove(req: Request, res: Response) {
    await this.couponsService.remove(req.params.id);
    res.json({ message: 'Đã xóa mã giảm giá.' });
  }
}
