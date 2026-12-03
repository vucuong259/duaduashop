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
  categorySchema,
  departmentSchema,
  divisionSchema,
  updateCategorySchema,
  updateDepartmentSchema,
  updateDivisionSchema,
} from './master-data.dto';
import { MasterDataService } from './master-data.service';

@Controller('/api/erp/master-data')
@UseGuards(AuthGuard, AdminGuard)
export class MasterDataController {
  constructor(private readonly masterDataService: MasterDataService) {}

  @Get('/')
  async getOverview(_req: Request, res: Response) {
    const data = await this.masterDataService.getOverview();
    res.json(data);
  }

  @Post('/categories')
  async createCategory(req: Request, res: Response) {
    const dto = validateDto(categorySchema, req.body);
    const category = await this.masterDataService.createCategory(dto);
    res.status(201).json({ category });
  }

  @Patch('/categories/:id')
  async updateCategory(req: Request, res: Response) {
    const dto = validateDto(updateCategorySchema, req.body);
    const category = await this.masterDataService.updateCategory(req.params.id, dto);
    res.json({ category });
  }

  @Delete('/categories/:id')
  async deleteCategory(req: Request, res: Response) {
    await this.masterDataService.deleteCategory(req.params.id);
    res.json({ message: 'Đã xóa danh mục.' });
  }

  @Post('/departments')
  async createDepartment(req: Request, res: Response) {
    const dto = validateDto(departmentSchema, req.body);
    const department = await this.masterDataService.createDepartment(dto);
    res.status(201).json({ department });
  }

  @Patch('/departments/:id')
  async updateDepartment(req: Request, res: Response) {
    const dto = validateDto(updateDepartmentSchema, req.body);
    const department = await this.masterDataService.updateDepartment(req.params.id, dto);
    res.json({ department });
  }

  @Delete('/departments/:id')
  async deleteDepartment(req: Request, res: Response) {
    await this.masterDataService.deleteDepartment(req.params.id);
    res.json({ message: 'Đã xóa phòng ban.' });
  }

  @Post('/divisions')
  async createDivision(req: Request, res: Response) {
    const dto = validateDto(divisionSchema, req.body);
    const division = await this.masterDataService.createDivision(dto);
    res.status(201).json({ division });
  }

  @Patch('/divisions/:id')
  async updateDivision(req: Request, res: Response) {
    const dto = validateDto(updateDivisionSchema, req.body);
    const division = await this.masterDataService.updateDivision(req.params.id, dto);
    res.json({ division });
  }

  @Delete('/divisions/:id')
  async deleteDivision(req: Request, res: Response) {
    await this.masterDataService.deleteDivision(req.params.id);
    res.json({ message: 'Đã xóa bộ phận.' });
  }
}
