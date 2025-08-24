import request from 'supertest';
import Fastify from 'fastify';
import { registerRoutes } from '../src/routes';

describe('Message routes', () => {
  const app = Fastify();
  let token: string;
  beforeAll(async () => {
    await registerRoutes(app);
    // Signup and login to get token
    await request(app.server)
      .post('/signup')
      .send({ email: 'msg@example.com', password: 'password123' });
    const res = await request(app.server)
      .post('/login')
      .send({ email: 'msg@example.com', password: 'password123' });
    token = res.body.token;
  });

  it('should send a message', async () => {
    const res = await request(app.server)
      .post('/send-message')
      .set('Authorization', `Bearer ${token}`)
      .send({ to: 'to@example.com', subject: 'Test', body: 'Hello', from: 'msg@example.com' });
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBeDefined();
  });

  it('should get inbox', async () => {
    const res = await request(app.server)
      .get('/inbox')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.messages)).toBe(true);
  });
});
