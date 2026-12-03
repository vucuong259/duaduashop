import { Request } from 'express';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types';
import { ForbiddenException, UnauthorizedException } from './exceptions';

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

export interface CanActivate {
  canActivate(req: AuthenticatedRequest): boolean | Promise<boolean>;
}

export type GuardConstructor = new () => CanActivate;

export function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'dev-secret-change-in-production';
}

export function signJwtToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice('Bearer '.length).trim();
}

export class AuthGuard implements CanActivate {
  canActivate(req: AuthenticatedRequest): boolean {
    const token = extractBearerToken(req);
    if (!token) {
      throw new UnauthorizedException('Vui lòng đăng nhập để tiếp tục.');
    }

    try {
      req.user = jwt.verify(token, getJwtSecret()) as JwtPayload;
      return true;
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
    }
  }
}

export class OptionalAuthGuard implements CanActivate {
  canActivate(req: AuthenticatedRequest): boolean {
    const token = extractBearerToken(req);
    if (!token) return true;

    try {
      req.user = jwt.verify(token, getJwtSecret()) as JwtPayload;
    } catch {
      // Invalid token is ignored on optional-auth routes
    }
    return true;
  }
}

export class AdminGuard implements CanActivate {
  canActivate(req: AuthenticatedRequest): boolean {
    if (!req.user) {
      throw new UnauthorizedException('Vui lòng đăng nhập để tiếp tục.');
    }
    if (req.user.role !== 'admin') {
      throw new ForbiddenException('Bạn không có quyền quản trị viên.');
    }
    return true;
  }
}
