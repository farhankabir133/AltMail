import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET!;

export async function jwtVerify(request: FastifyRequest, reply: FastifyReply) {
  try {
    const auth = request.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) throw new Error('No token');
    const token = auth.slice(7);
    const payload = jwt.verify(token, JWT_SECRET);
    (request as any).user = payload;
  } catch (e) {
    reply.code(401).send({ error: 'Unauthorized' });
  }
}
