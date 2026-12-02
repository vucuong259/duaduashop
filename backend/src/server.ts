import 'dotenv/config';
import app from './app';
import { connectDatabase } from './config/database';
import { seedDatabase } from './data/seed';

const PORT = Number(process.env.PORT || 4000);

async function bootstrap(): Promise<void> {
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev-secret-change-in-production')
  ) {
    throw new Error('JWT_SECRET must be set to a strong secret in production.');
  }

  try {
    await connectDatabase();
    await seedDatabase();

    app.listen(PORT, () => {
      console.log(`Ecommerce backend listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

bootstrap();
