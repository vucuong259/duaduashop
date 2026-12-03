import { Request, Response } from 'express';
import {
  AdminGuard,
  AuthGuard,
  Controller,
  Get,
  Patch,
  Post,
  UseGuards,
  validateDto,
} from '../../core';
import { createShipmentSchema, updateShipmentStatusSchema } from './shipping.dto';
import { ShippingService } from './shipping.service';

@Controller('/api/erp/shipping')
@UseGuards(AuthGuard, AdminGuard)
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  @Get('/')
  async getOverview(_req: Request, res: Response) {
    const result = await this.shippingService.getOverview();
    res.json(result);
  }

  @Post('/')
  async createShipment(req: Request, res: Response) {
    const dto = validateDto(createShipmentSchema, req.body, 'Dữ liệu tạo vận đơn không hợp lệ.');
    const shipment = await this.shippingService.createShipment(dto);
    res.status(201).json({ shipment });
  }

  @Patch('/:id/status')
  async updateStatus(req: Request, res: Response) {
    const dto = validateDto(
      updateShipmentStatusSchema,
      req.body,
      'Trạng thái vận đơn không hợp lệ.'
    );
    const shipment = await this.shippingService.updateStatus(req.params.id, dto);
    res.json({ shipment });
  }
}
