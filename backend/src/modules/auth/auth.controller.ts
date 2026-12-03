import { Request, Response } from 'express';
import {
  AuthenticatedRequest,
  AuthGuard,
  Controller,
  Get,
  Post,
  UseGuards,
  validateDto,
} from '../../core';
import { loginSchema, registerSchema } from './auth.dto';
import { AuthService } from './auth.service';

@Controller('/api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/register')
  async register(req: Request, res: Response) {
    const dto = validateDto(registerSchema, req.body);
    const result = await this.authService.register(dto);
    res.status(201).json(result);
  }

  @Post('/login')
  async login(req: Request, res: Response) {
    const dto = validateDto(loginSchema, req.body);
    const result = await this.authService.login(dto);
    res.json(result);
  }

  @Get('/me')
  @UseGuards(AuthGuard)
  async me(req: AuthenticatedRequest, res: Response) {
    const user = await this.authService.getProfile(req.user?.userId);
    res.json({ user });
  }
}
