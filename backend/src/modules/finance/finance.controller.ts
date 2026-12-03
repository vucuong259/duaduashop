import { Request, Response } from 'express';
import {
  AdminGuard,
  AuthGuard,
  Controller,
  Delete,
  Get,
  Post,
  UseGuards,
  validateDto,
} from '../../core';
import { createFinanceEntrySchema } from './finance.dto';
import { FinanceService } from './finance.service';

@Controller('/api/erp/finance')
@UseGuards(AuthGuard, AdminGuard)
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('/')
  async getOverview(req: Request, res: Response) {
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;
    const result = await this.financeService.getOverview(type);
    res.json(result);
  }

  @Post('/')
  async createEntry(req: Request, res: Response) {
    const dto = validateDto(
      createFinanceEntrySchema,
      req.body,
      'Dữ liệu thu/chi không hợp lệ.'
    );
    const entry = await this.financeService.createEntry(dto);
    res.status(201).json({ entry });
  }

  @Delete('/:id')
  async deleteEntry(req: Request, res: Response) {
    await this.financeService.deleteEntry(req.params.id);
    res.json({ message: 'Đã xóa bút toán tài chính.' });
  }
}
