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
import { createEmployeeSchema, createPayrollSchema, updateEmployeeSchema } from './hr.dto';
import { HrService } from './hr.service';

@Controller('/api/erp/hr')
@UseGuards(AuthGuard, AdminGuard)
export class HrController {
  constructor(private readonly hrService: HrService) {}

  @Get('/employees')
  async listEmployees(_req: Request, res: Response) {
    const employees = await this.hrService.listEmployees();
    res.json({ employees });
  }

  @Post('/employees')
  async createEmployee(req: Request, res: Response) {
    const dto = validateDto(createEmployeeSchema, req.body, 'Dữ liệu nhân sự không hợp lệ.');
    const employee = await this.hrService.createEmployee(dto);
    res.status(201).json({ employee });
  }

  @Patch('/employees/:id')
  async updateEmployee(req: Request, res: Response) {
    const dto = validateDto(updateEmployeeSchema, req.body, 'Dữ liệu cập nhật không hợp lệ.');
    const employee = await this.hrService.updateEmployee(req.params.id, dto);
    res.json({ employee });
  }

  @Delete('/employees/:id')
  async deleteEmployee(req: Request, res: Response) {
    await this.hrService.deleteEmployee(req.params.id);
    res.json({ message: 'Đã xóa hồ sơ nhân viên.' });
  }

  @Get('/payroll')
  async listPayroll(req: Request, res: Response) {
    const month = typeof req.query.month === 'string' ? req.query.month : undefined;
    const payrolls = await this.hrService.listPayroll(month);
    res.json({ payrolls });
  }

  @Post('/payroll')
  async createPayroll(req: Request, res: Response) {
    const dto = validateDto(createPayrollSchema, req.body, 'Dữ liệu bảng lương không hợp lệ.');
    const payroll = await this.hrService.createPayroll(dto);
    res.status(201).json({ payroll });
  }

  @Patch('/payroll/:id/pay')
  async payPayroll(req: Request, res: Response) {
    const payroll = await this.hrService.payPayroll(req.params.id);
    res.json({ payroll });
  }
}
