import cors from 'cors';
import express from 'express';
import { AppModule } from './app.module';
import { getDatabaseStatus } from './config/database';
import { AppFactory } from './core';

export function createApplication() {
  const app = AppFactory.createBaseExpressApp();

  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim());

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'ecommerce-backend',
      architecture: 'oop-modular',
      database: getDatabaseStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  AppFactory.mountModules(app, new AppModule());
  AppFactory.attachNotFoundAndExceptionFilter(app);

  return app;
}

const app = createApplication();
export default app;
