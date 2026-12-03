import { Request, Response } from 'express';
import {
  AdminGuard,
  AuthenticatedRequest,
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
  createPurchaseOrderSchema,
  createSupplierSchema,
  updatePoStatusSchema,
} from './purchasing.dto';
import { PurchasingService } from './purchasing.service';

@Controller('/api/erp/purchasing')
@UseGuards(AuthGuard, AdminGuard)
export class PurchasingController {
  constructor(private readonly purchasingService: PurchasingService) {}

  @Get('/suppliers')
  async listSuppliers(_req: Request, res: Response) {
    const suppliers = await this.purchasingService.listSuppliers();
    res.json({ suppliers });
  }

  @Post('/suppliers')
  async createSupplier(req: Request, res: Response) {
    const dto = validateDto(
      createSupplierSchema,
      req.body,
      'Thông tin nhà cung cấp không hợp lệ.'
    );
    const supplier = await this.purchasingService.createSupplier(dto);
    res.status(201).json({ supplier });
  }

  @Delete('/suppliers/:id')
  async deleteSupplier(req: Request, res: Response) {
    await this.purchasingService.deleteSupplier(req.params.id);
    res.json({ message: 'Đã xóa nhà cung cấp.' });
  }

  @Get('/orders')
  async listOrders(_req: Request, res: Response) {
    const purchaseOrders = await this.purchasingService.listOrders();
    res.json({ purchaseOrders });
  }

  @Post('/orders')
  async createOrder(req: Request, res: Response) {
    const dto = validateDto(createPurchaseOrderSchema, req.body, 'Đơn nhập hàng không hợp lệ.');
    const purchaseOrder = await this.purchasingService.createOrder(dto);
    res.status(201).json({ purchaseOrder });
  }

  @Patch('/orders/:id/status')
  async updateOrderStatus(req: AuthenticatedRequest, res: Response) {
    const dto = validateDto(updatePoStatusSchema, req.body, 'Trạng thái đơn nhập không hợp lệ.');
    const purchaseOrder = await this.purchasingService.updateOrderStatus(
      req.params.id,
      dto.status,
      req.user?.email
    );
    res.json({ purchaseOrder });
  }
}
