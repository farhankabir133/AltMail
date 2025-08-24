import { db } from '../db';
import { messages } from '../db/schema';
import { sendMailgunEmail } from './mailService';

import { eq, desc } from 'drizzle-orm';

export async function sendMessage({ userId, to, subject, body, from }: { userId: string, to: string, subject: string, body: string, from: string }) {
  const [msg] = await db.insert(messages).values({ userId, to, subject, body, from }).returning();
  await sendMailgunEmail({ to, subject, body, from });
  return msg;
}

export async function getInbox(userId: string, page = 1, pageSize = 20) {
  const offset = (page - 1) * pageSize;
  const msgs = await db.select().from(messages)
    .where(eq(messages.userId, userId))
    .orderBy(desc(messages.createdAt))
    .limit(pageSize)
    .offset(offset);
  return msgs;
}
