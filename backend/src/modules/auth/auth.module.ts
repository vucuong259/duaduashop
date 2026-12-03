import { AppModuleDefinition } from '../../core';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

export class AuthModule implements AppModuleDefinition {
  readonly service = new AuthService();
  readonly controllers = [new AuthController(this.service)];
}
