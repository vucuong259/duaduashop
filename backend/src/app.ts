import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import { getDatabaseStatus } from './config/database';
import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';
import landingPageRoutes from './routes/landingPages';
import orderRoutes from './routes/orders';
import productRoutes from './routes/products';

const app = express();
app.set('trust proxy', 1);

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
    database: getDatabaseStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/landing-pages', landingPageRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: 'API endpoint không tồn tại.' });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Unhandled Error]', err);
  res.status(500).json({ message: 'Lỗi hệ thống nội bộ.' });
});

export default app;
