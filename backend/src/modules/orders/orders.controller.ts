import { Request, Response } from 'express';
import {
  AdminGuard,
  AuthenticatedRequest,
  AuthGuard,
  Controller,
  Get,
  OptionalAuthGuard,
  Patch,
  Post,
  UseGuards,
  validateDto,
} from '../../core';
import {
  createOrderSchema,
  createPosOrderSchema,
  updateOrderStatusSchema,
  updatePaymentStatusSchema,
} from './orders.dto';
import { OrdersService } from './orders.service';

@Controller('/api/orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('/')
  @UseGuards(OptionalAuthGuard)
  async create(req: AuthenticatedRequest, res: Response) {
    const dto = validateDto(createOrderSchema, req.body, 'Thông tin đặt hàng không hợp lệ.');
    const order = await this.ordersService.createOrder(dto, req.user?.userId);
    res.status(201).json({ order });
  }

  @Post('/pos')
  @UseGuards(AuthGuard, AdminGuard)
  async createPos(req: Request, res: Response) {
    const dto = validateDto(createPosOrderSchema, req.body, 'Thông tin đơn POS không hợp lệ.');
    const order = await this.ordersService.createPosOrder(dto);
    res.status(201).json({ order });
  }

  @Get('/my')
  @UseGuards(AuthGuard)
  async listMyOrders(req: AuthenticatedRequest, res: Response) {
    const orders = await this.ordersService.listUserOrders(req.user?.userId);
    res.json({ orders });
  }

  @Post('/:id/cancel')
  @UseGuards(AuthGuard)
  async cancelMyOrder(req: AuthenticatedRequest, res: Response) {
    const order = await this.ordersService.cancelMyOrder(req.params.id, req.user?.userId);
    res.json({ order });
  }

  @Get('/')
  @UseGuards(AuthGuard, AdminGuard)
  async listAllOrders(_req: Request, res: Response) {
    const orders = await this.ordersService.listAllOrders();
    res.json({ orders });
  }

  @Patch('/:id/status')
  @UseGuards(AuthGuard, AdminGuard)
  async updateStatus(req: Request, res: Response) {
    const dto = validateDto(
      updateOrderStatusSchema,
      req.body,
      'Trạng thái đơn hàng không hợp lệ.'
    );
    const order = await this.ordersService.updateStatus(req.params.id, dto.status);
    res.json({ order });
  }

  @Patch('/:id/payment')
  @UseGuards(AuthGuard, AdminGuard)
  async updatePayment(req: Request, res: Response) {
    const dto = validateDto(
      updatePaymentStatusSchema,
      req.body,
      'Trạng thái thanh toán không hợp lệ.'
    );
    const order = await this.ordersService.updatePaymentStatus(req.params.id, dto.paymentStatus);
    res.json({ order });
  }
}
