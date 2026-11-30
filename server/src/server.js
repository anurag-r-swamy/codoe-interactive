import http from 'http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { config } from './config/env.js';
import { connectDB } from './config/db.js';
import { setupSocketIO } from './socket/socketHandler.js';

// Global resilience handlers to prevent unexpected nodemon crashes
process.on('uncaughtException', (err) => {
  console.error('[Process Uncaught Exception]:', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('[Process Unhandled Rejection]:', reason);
});

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);

  // Setup Socket.IO
  const io = new Server(server, {
    cors: {
      origin: (origin, callback) => callback(null, true), // Allow all origins for dev/demo over LAN
      credentials: true,
      methods: ['GET', 'POST'],
    },
    pingTimeout: 30000,
    pingInterval: 10000,
  });

  app.set('io', io);
  setupSocketIO(io);

  // Listen on 0.0.0.0 so devices on local network can access
  server.listen(config.port, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(`🚀 CodeSync Server running on:`);
    console.log(`   - Local:            http://localhost:${config.port}`);
    console.log(`   - Network (LAN):    http://172.17.5.180:${config.port}`);
    console.log(`   - Environment:      ${config.nodeEnv}`);
    console.log(`====================================================`);
  });

  // Connect to Database (background resilient connection)
  connectDB().catch((err) => {
    console.warn('[Database] Initial connection attempt error:', err.message);
  });

  // Graceful shutdown
  const shutdown = () => {
    console.log('\n[Server] Shutting down gracefully...');
    server.close(() => {
      console.log('[Server] HTTP and Socket server closed.');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
