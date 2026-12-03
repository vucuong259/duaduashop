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
import { createProductSchema, updateProductSchema } from './products.dto';
import { ProductsService } from './products.service';

@Controller('/api/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('/categories')
  async getCategories(_req: Request, res: Response) {
    const categories = await this.productsService.getCategories();
    res.json({ categories });
  }

  @Get('/')
  async list(req: Request, res: Response) {
    const products = await this.productsService.list({
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      categoryId: typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined,
      sort: typeof req.query.sort === 'string' ? req.query.sort : undefined,
      featured: typeof req.query.featured === 'string' ? req.query.featured : undefined,
    });
    res.json({ products, total: products.length });
  }

  @Get('/:id')
  async getById(req: Request, res: Response) {
    const product = await this.productsService.getByIdOrSlug(req.params.id);
    res.json({ product });
  }

  @Post('/')
  @UseGuards(AuthGuard, AdminGuard)
  async create(req: Request, res: Response) {
    const dto = validateDto(createProductSchema, req.body, 'Dữ liệu sản phẩm không hợp lệ.');
    const product = await this.productsService.create(dto);
    res.status(201).json({ product });
  }

  @Patch('/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async update(req: Request, res: Response) {
    const dto = validateDto(updateProductSchema, req.body, 'Dữ liệu cập nhật không hợp lệ.');
    const product = await this.productsService.update(req.params.id, dto);
    res.json({ product });
  }

  @Delete('/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async remove(req: Request, res: Response) {
    await this.productsService.remove(req.params.id);
    res.json({ message: 'Đã xóa sản phẩm thành công.' });
  }
}
