import { Request, Response } from 'express';
import {
  AdminGuard,
  AuthenticatedRequest,
  AuthGuard,
  Controller,
  Get,
  Patch,
  UseGuards,
  validateDto,
} from '../../core';
import { updateUserRoleSchema } from './admin.dto';
import { AdminService } from './admin.service';

@Controller('/api/admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('/stats')
  async getStats(_req: Request, res: Response) {
    const stats = await this.adminService.getStats();
    res.json({ stats });
  }

  @Get('/users')
  async listUsers(_req: Request, res: Response) {
    const users = await this.adminService.listUsers();
    res.json({ users });
  }

  @Patch('/users/:id/role')
  async updateUserRole(req: AuthenticatedRequest, res: Response) {
    const dto = validateDto(updateUserRoleSchema, req.body, 'Vai trò không hợp lệ.');
    const user = await this.adminService.updateUserRole(
      req.params.id,
      dto.role,
      req.user?.userId
    );
    res.json({ user });
  }
}
