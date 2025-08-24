import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { sendMessage, getInbox } from '../services/messageService';
import { jwtVerify } from '../plugins/jwt';

export async function registerMessageRoutes(app: FastifyInstance) {
  app.post('/send-message', { preHandler: jwtVerify }, async (request, reply) => {
    const bodySchema = z.object({
      to: z.string().email(),
      subject: z.string().min(1),
      body: z.string().min(1),
      from: z.string().email().optional(),
    });
    const { to, subject, body, from } = bodySchema.parse(request.body);
    const userId = (request as any).user.userId;
    try {
      const msg = await sendMessage({ userId, to, subject, body, from: from || (request as any).user.email });
      reply.send({ message: msg });
    } catch (e: any) {
      reply.code(400).send({ error: e.message });
    }
  });

  app.get('/inbox', { preHandler: jwtVerify }, async (request, reply) => {
    const querySchema = z.object({ page: z.coerce.number().min(1).default(1) });
    const { page } = querySchema.parse(request.query);
    const userId = (request as any).user.userId;
    try {
      const messages = await getInbox(userId, page);
      reply.send({ messages });
    } catch (e: any) {
      reply.code(400).send({ error: e.message });
    }
  });
}
