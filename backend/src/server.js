import http from 'http';
import { createApp } from './app.js';
import { env, validateEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import { initSocket } from './services/socketService.js';

async function startServer() {
  validateEnv();
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.port, () => {
    console.log(`PIAMS API & Socket.IO server running on http://localhost:${env.port}`);
    console.log(`Environment: ${env.nodeEnv}`);
  });

  const shutdown = () => {
    console.log('Shutting down gracefully...');
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Fatal startup error:', err.message);
  process.exit(1);
});
