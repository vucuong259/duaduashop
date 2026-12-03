import bcrypt from 'bcryptjs';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  signJwtToken,
  UnauthorizedException,
} from '../../core';
import { toPublicUser, UserModel } from '../../models/User';
import { PublicUser } from '../../types';
import { LoginDto, RegisterDto } from './auth.dto';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

@Injectable()
export class AuthService {
  async register(dto: RegisterDto): Promise<AuthResult> {
    const exists = await UserModel.exists({ email: dto.email });
    if (exists) {
      throw new ConflictException('Email này đã được đăng ký.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const created = await UserModel.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
      role: 'customer',
    });

    const token = signJwtToken({
      userId: created._id.toString(),
      email: created.email,
      role: created.role,
    });

    return { token, user: toPublicUser(created) };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await UserModel.findOne({ email: dto.email });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.');
    }

    const token = signJwtToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return { token, user: toPublicUser(user) };
  }

  async getProfile(userId?: string): Promise<PublicUser> {
    const user = userId ? await UserModel.findById(userId) : null;
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản.');
    }
    return toPublicUser(user);
  }
}
