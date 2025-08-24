import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { signup, login } from '../services/authService';

export async function registerAuthRoutes(app: FastifyInstance) {
  app.post('/signup', async (request, reply) => {
    const bodySchema = z.object({ email: z.string().email(), password: z.string().min(6) });
    const { email, password } = bodySchema.parse(request.body);
    try {
      const user = await signup(email, password);
      reply.send({ user });
    } catch (e: any) {
      reply.code(400).send({ error: e.message });
    }
  });

  app.post('/login', async (request, reply) => {
    const bodySchema = z.object({ email: z.string().email(), password: z.string().min(6) });
    const { email, password } = bodySchema.parse(request.body);
    try {
      const { user, token } = await login(email, password);
      reply.send({ user, token });
    } catch (e: any) {
      reply.code(400).send({ error: e.message });
    }
  });
}
