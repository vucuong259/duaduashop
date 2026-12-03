import express, { Express, NextFunction, Request, Response, Router } from 'express';
import { getControllerMetadata } from './decorators';
import { HttpException } from './exceptions';
import { AuthenticatedRequest, CanActivate, GuardConstructor } from './guards';

export interface AppModuleDefinition {
  controllers?: object[];
  imports?: AppModuleDefinition[];
}

function collectControllers(mod: AppModuleDefinition): object[] {
  const controllers: object[] = [];
  if (mod.imports) {
    for (const child of mod.imports) {
      controllers.push(...collectControllers(child));
    }
  }
  if (mod.controllers) {
    controllers.push(...mod.controllers);
  }
  return controllers;
}

export class AppFactory {
  private static guardInstances = new Map<GuardConstructor, CanActivate>();

  private static resolveGuard(GuardClass: GuardConstructor): CanActivate {
    let instance = this.guardInstances.get(GuardClass);
    if (!instance) {
      instance = new GuardClass();
      this.guardInstances.set(GuardClass, instance);
    }
    return instance;
  }

  static mountModules(app: Express, rootModule: AppModuleDefinition): void {
    const controllers = collectControllers(rootModule);

    for (const controller of controllers) {
      const { prefix, classGuards, routes, methodGuards } = getControllerMetadata(controller);
      const router = Router();

      for (const route of routes) {
        const guards = [...classGuards, ...(methodGuards.get(route.handlerName) || [])];
        const handler = (controller as Record<string | symbol, unknown>)[route.handlerName];
        if (typeof handler !== 'function') continue;

        router[route.method](
          route.path,
          async (req: Request, res: Response, next: NextFunction) => {
            try {
              for (const GuardClass of guards) {
                const guard = this.resolveGuard(GuardClass);
                const allowed = await guard.canActivate(req as AuthenticatedRequest);
                if (!allowed) return;
              }
              await (handler as (req: Request, res: Response) => unknown).call(
                controller,
                req,
                res
              );
            } catch (err) {
              next(err);
            }
          }
        );
      }

      app.use(prefix, router);
    }
  }

  static attachNotFoundAndExceptionFilter(app: Express): void {
    app.use((_req, res) => {
      res.status(404).json({ message: 'API endpoint không tồn tại.' });
    });

    app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
      if (err instanceof HttpException) {
        res.status(err.statusCode).json({ message: err.message });
        return;
      }
      console.error('[Unhandled Error]', err);
      res.status(500).json({ message: 'Lỗi hệ thống nội bộ.' });
    });
  }

  static createBaseExpressApp(): Express {
    const app = express();
    app.set('trust proxy', 1);
    return app;
  }
}
