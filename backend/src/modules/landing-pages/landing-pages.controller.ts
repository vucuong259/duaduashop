import { Request, Response } from 'express';
import {
  AdminGuard,
  AuthenticatedRequest,
  AuthGuard,
  Controller,
  Delete,
  Get,
  OptionalAuthGuard,
  Patch,
  Post,
  UseGuards,
  validateDto,
} from '../../core';
import { createLandingPageSchema, updateLandingPageSchema } from './landing-pages.dto';
import { LandingPagesService } from './landing-pages.service';

@Controller('/api/landing-pages')
export class LandingPagesController {
  constructor(private readonly landingPagesService: LandingPagesService) {}

  @Get('/public/:slug')
  @UseGuards(OptionalAuthGuard)
  async getPublic(req: AuthenticatedRequest, res: Response) {
    const result = await this.landingPagesService.getPublicRendered(
      req.params.slug,
      req.query as Record<string, unknown>,
      req.user?.role === 'admin'
    );
    res.json(result);
  }

  @Get('/')
  @UseGuards(AuthGuard, AdminGuard)
  async list(_req: Request, res: Response) {
    const landingPages = await this.landingPagesService.list();
    res.json({ landingPages });
  }

  @Get('/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async getById(req: Request, res: Response) {
    const landingPage = await this.landingPagesService.getById(req.params.id);
    res.json({ landingPage });
  }

  @Post('/')
  @UseGuards(AuthGuard, AdminGuard)
  async create(req: Request, res: Response) {
    const dto = validateDto(createLandingPageSchema, req.body);
    const landingPage = await this.landingPagesService.create(dto);
    res.status(201).json({ landingPage });
  }

  @Patch('/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async update(req: Request, res: Response) {
    const dto = validateDto(updateLandingPageSchema, req.body, 'Dữ liệu cập nhật không hợp lệ.');
    const landingPage = await this.landingPagesService.update(req.params.id, dto);
    res.json({ landingPage });
  }

  @Delete('/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async remove(req: Request, res: Response) {
    await this.landingPagesService.remove(req.params.id);
    res.json({ message: 'Đã xóa landing page thành công.' });
  }
}
