import { Request, Response } from 'express';
import {
  AdminGuard,
  AuthenticatedRequest,
  AuthGuard,
  Controller,
  Get,
  Post,
  UseGuards,
  validateDto,
} from '../../core';
import { adjustStockSchema } from './inventory.dto';
import { InventoryService } from './inventory.service';

@Controller('/api/erp/inventory')
@UseGuards(AuthGuard, AdminGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('/')
  async getOverview(_req: Request, res: Response) {
    const result = await this.inventoryService.getOverview();
    res.json(result);
  }

  @Post('/adjust')
  async adjustStock(req: AuthenticatedRequest, res: Response) {
    const dto = validateDto(adjustStockSchema, req.body, 'Dữ liệu điều chỉnh kho không hợp lệ.');
    const result = await this.inventoryService.adjustStock(dto, req.user?.email);
    res.status(201).json(result);
  }
}
