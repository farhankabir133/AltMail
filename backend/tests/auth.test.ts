import request from 'supertest';
import Fastify from 'fastify';
import { registerRoutes } from '../src/routes';

describe('Auth routes', () => {
  const app = Fastify();
  beforeAll(async () => {
    await registerRoutes(app);
  });

  it('should sign up a new user', async () => {
    const res = await request(app.server)
      .post('/signup')
      .send({ email: 'test@example.com', password: 'password123' });
    expect(res.statusCode).toBe(200);
    expect(res.body.user).toBeDefined();
  });

  it('should login with correct credentials', async () => {
    await request(app.server)
      .post('/signup')
      .send({ email: 'login@example.com', password: 'password123' });
    const res = await request(app.server)
      .post('/login')
      .send({ email: 'login@example.com', password: 'password123' });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
  });
});
