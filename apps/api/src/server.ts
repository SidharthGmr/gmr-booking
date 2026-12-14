// Must be the first import: InversifyJS decorators rely on the Reflect metadata API.
import 'reflect-metadata';
import { SOCKET_PATH } from '@taxi/shared';
import { createServer } from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { container } from './container/inversify.config';
import { TYPES } from './container/types';
import { prisma } from './database/prisma';
import { IRealtimeService } from './interfaces/services';
import { createSocketServer } from './realtime/socket-gateway';

/* eslint-disable no-console */
async function bootstrap() {
  await prisma.$connect();
  console.log('✅ Connected to PostgreSQL');

  const app = createApp();
  // Express and Socket.IO share one HTTP server, so both are reachable on one port.
  const server = createServer(app);

  const io = createSocketServer(server);
  container.get<IRealtimeService>(TYPES.RealtimeService).attach(io);

  server.listen(env.PORT, () => {
    console.log(`🚕 SwiftCab API running on http://localhost:${env.PORT}${env.API_PREFIX}`);
    console.log(`📚 Swagger docs at   http://localhost:${env.PORT}/api/docs`);
    console.log(`⚡ Realtime (socket.io) at ws://localhost:${env.PORT}${SOCKET_PATH}`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n${signal} received — shutting down gracefully…`);
    // Close sockets first so clients get a clean disconnect and reconnect elsewhere.
    io.close(() => {
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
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
