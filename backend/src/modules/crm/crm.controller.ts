import { Request, Response } from 'express';
import {
  AdminGuard,
  AuthGuard,
  Controller,
  Get,
  Put,
  UseGuards,
  validateDto,
} from '../../core';
import { updateCustomerProfileSchema } from './crm.dto';
import { CrmService } from './crm.service';

@Controller('/api/erp/crm')
@UseGuards(AuthGuard, AdminGuard)
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  @Get('/customers')
  async listCustomers(_req: Request, res: Response) {
    const customers = await this.crmService.listCustomers();
    res.json({ customers });
  }

  @Put('/customers/:email')
  async upsertProfile(req: Request, res: Response) {
    const dto = validateDto(
      updateCustomerProfileSchema,
      req.body,
      'Dữ liệu chăm sóc khách hàng không hợp lệ.'
    );
    const profile = await this.crmService.upsertCustomerProfile(req.params.email, dto);
    res.json({ profile });
  }
}
