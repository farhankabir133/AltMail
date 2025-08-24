import { FastifyInstance } from 'fastify';
import { registerAuthRoutes } from '../controllers/authController';
import { registerMessageRoutes } from '../controllers/messageController';

export async function registerRoutes(app: FastifyInstance) {
  await registerAuthRoutes(app);
  await registerMessageRoutes(app);
  app.get('/health', async () => ({ status: 'ok' }));
}
