// Must be the first import: InversifyJS decorators rely on the Reflect metadata API.
import 'reflect-metadata';
import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './database/prisma';

/* eslint-disable no-console */
async function bootstrap() {
  await prisma.$connect();
  console.log('✅ Connected to PostgreSQL');

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`🚕 SwiftCab API running on http://localhost:${env.PORT}${env.API_PREFIX}`);
    console.log(`📚 Swagger docs at   http://localhost:${env.PORT}/api/docs`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n${signal} received — shutting down gracefully…`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch(async (error) => {
  console.error('❌ Failed to start server:', error);
  await prisma.$disconnect();
  process.exit(1);
});
