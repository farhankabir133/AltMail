
import Fastify from 'fastify';
import dotenv from 'dotenv';
import { registerRoutes } from './routes/index';
import logger from './logger';

// Load env vars
dotenv.config();

const app = Fastify({ logger });

// Register routes (to be implemented)
registerRoutes(app);

const start = async () => {
  try {
  await app.listen({ port: Number(process.env.PORT) || 3000, host: '0.0.0.0' });
  app.log.info(`Server running on port ${process.env.PORT || 3000}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();

// Graceful shutdown
process.on('SIGINT', () => app.close());
process.on('SIGTERM', () => app.close());
