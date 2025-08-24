

import formData from 'form-data';
import Mailgun from 'mailgun.js';

export async function sendMailgunEmail({ to, subject, body, from }: { to: string, subject: string, body: string, from: string }) {
  if (!process.env.MAILGUN_API_KEY || !process.env.MAILGUN_DOMAIN) return;
  const mailgun = new Mailgun(formData);
  const mg = mailgun.client({
    username: 'api',
    key: process.env.MAILGUN_API_KEY!,
  });
  const domain = process.env.MAILGUN_DOMAIN!;
  await mg.messages.create(domain, {
    from: from || `AltMail <noreply@${domain}>`,
    to,
    subject,
    text: body,
  });
}

export async function sendWelcomeEmail(to: string) {
  if (!process.env.MAILGUN_API_KEY || !process.env.MAILGUN_DOMAIN) return;
  const mailgun = new Mailgun(formData);
  const mg = mailgun.client({
    username: 'api',
    key: process.env.MAILGUN_API_KEY!,
  });
  const domain = process.env.MAILGUN_DOMAIN!;
  await mg.messages.create(domain, {
    from: `AltMail <noreply@${domain}>`,
    to,
    subject: 'Welcome to AltMail!',
    text: 'Thank you for signing up for AltMail. Enjoy your secure, temporary email service!'
  });
}
