import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTempEmailSchema, insertPaymentSchema } from "@shared/schema";
import crypto from "crypto";
import sanitizeHtml from "sanitize-html";
import nodemailer from 'nodemailer';

export async function registerRoutes(app: Express): Promise<Server> {
  // in-memory map to store provider auth tokens keyed by tempEmail id
  const mailTokens = new Map<string, string>();
  // in-memory map to track provider message ids we've already stored for each tempEmail
  const mailMessageIds = new Map<string, Set<string>>();
  // SSE clients per tempEmail id
  const sseClients = new Map<string, Set<import('http').ServerResponse>>();
  
  // Generate temporary email
  app.post("/api/email/generate", async (req, res) => {
    try {
      // Use Mail.tm to create an ephemeral account/address and return that as the temp email
      const apiBase = process.env.MAILTM_BASE || 'https://api.mail.tm';

      // pick a domain from mail.tm
      const domainsResp = await fetch(`${apiBase}/domains`);
      const domainsJson = await domainsResp.json();
      const domains = Array.isArray(domainsJson) ? domainsJson : (domainsJson['hydra:member'] || []);
      if (!domains || domains.length === 0) {
        return res.status(500).json({ error: 'Unable to fetch mail domains from provider' });
      }

      // create a random address
      let randomName = crypto.randomBytes(6).toString('hex');
      let domain = domains[Math.floor(Math.random() * domains.length)];
      const email = `${randomName}@${domain.domain || domain.name || domain}`;
      const password = crypto.randomBytes(12).toString('hex');

      // attempt to create account - retry few times on collision
      let accountCreated = false;
      for (let attempt = 0; attempt < 4 && !accountCreated; attempt++) {
        try {
          const createResp = await fetch(`${apiBase}/accounts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ address: email, password }),
          });

          if (createResp.ok) {
            accountCreated = true;
            break;
          }

          // if exists or other error, try a new random name
          randomName = crypto.randomBytes(6).toString('hex');
          domain = domains[Math.floor(Math.random() * domains.length)];
        } catch (e) {
          randomName = crypto.randomBytes(6).toString('hex');
          domain = domains[Math.floor(Math.random() * domains.length)];
        }
      }

      if (!accountCreated) {
        return res.status(500).json({ error: 'Failed creating temp mail account' });
      }

      // authenticate to receive token
      const tokenResp = await fetch(`${apiBase}/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: email, password }),
      });

      if (!tokenResp.ok) {
        return res.status(500).json({ error: 'Failed to authenticate temp mail account' });
      }

      const tokenJson = await tokenResp.json();
      const token = tokenJson.token;

      const emailHash = crypto.createHash('md5').update(email).digest('hex');

      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 minutes by default

      const tempEmail = await storage.createTempEmail({
        email,
        emailHash,
        expiresAt,
        isPremium: false,
      });

  // store token in-memory for message polling
  mailTokens.set(tempEmail.id, token);
  // initialize message id set for deduplication
  mailMessageIds.set(tempEmail.id, new Set<string>());

      res.json(tempEmail);
    } catch (error) {
      console.error('Error generating email:', error);
      res.status(500).json({ error: "Failed to generate email" });
    }
  });

  // Get messages for email
  app.get("/api/email/:id/messages", async (req, res) => {
    try {
      const { id } = req.params;
      const tempEmail = await storage.getTempEmail(id);
      
      if (!tempEmail) {
        return res.status(404).json({ error: "Email not found" });
      }

      // Check if email has expired
      if (new Date() > tempEmail.expiresAt) {
        return res.status(410).json({ error: "Email has expired" });
      }

      // Fetch messages from the configured provider (Mail.tm by default)
      const token = mailTokens.get(id);
      const apiBase = process.env.MAILTM_BASE || 'https://api.mail.tm';

      if (!token) {
        // If we don't have a token (maybe server restarted), return stored messages only
        const stored = await storage.getMessagesByTempEmailId(id);
        return res.json(stored);
      }

      const messagesResp = await fetch(`${apiBase}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!messagesResp.ok) {
        console.error('Provider messages fetch failed', await messagesResp.text());
        const stored = await storage.getMessagesByTempEmailId(id);
        return res.json(stored);
      }

      const messagesJson = await messagesResp.json();
      const providerMessages = Array.isArray(messagesJson) ? messagesJson : (messagesJson['hydra:member'] || []);

      // Store new messages in our storage (only real messages from provider)
      const existingMessages = await storage.getMessagesByTempEmailId(id);
      const existingMessageIds = new Set(existingMessages.map(m => m.id));

      // get or create provider id set for this temp email
      let providerIdSet = mailMessageIds.get(id);
      if (!providerIdSet) {
        providerIdSet = new Set<string>();
        mailMessageIds.set(id, providerIdSet);
      }

      for (const apiMessage of providerMessages) {
        // Mail.tm uses `id` for message id
        const providerId = apiMessage.id;
        if (!providerId) continue;

        // skip if we've already stored this provider message (dedupe)
        if (providerIdSet.has(providerId)) continue;

        const sender = (apiMessage.from && (apiMessage.from.name ? `${apiMessage.from.name} <${apiMessage.from.address}>` : apiMessage.from.address)) || 'unknown@unknown';
        const subject = apiMessage.subject || '(no subject)';
        const textBody = apiMessage.text || apiMessage.intro || '';
        const rawHtml = apiMessage.html || null;

        // sanitize HTML to avoid scripts and unsafe content
        const safeHtml = rawHtml ? sanitizeHtml(rawHtml, {
          allowedTags: sanitizeHtml.defaults.allowedTags.concat([ 'img' ]),
          allowedAttributes: {
            a: [ 'href', 'name', 'target', 'rel' ],
            img: [ 'src', 'alt', 'title', 'width', 'height' ],
            '*': [ 'class', 'id', 'style' ],
          },
          transformTags: {
            'a': (tagName: any, attribs: any) => {
              // enforce safe links
              if (attribs && attribs.href && attribs.href.startsWith('javascript:')) {
                return { tagName: 'span', attribs: {}, text: attribs.href };
              }
              return { tagName: 'a', attribs: { ...attribs, rel: 'noreferrer noopener', target: '_blank' } };
            }
          }
        }) : null;

        // create message in storage
        await storage.createMessage({
          tempEmailId: id,
          sender,
          subject,
          textBody,
          htmlBody: safeHtml || undefined,
        });

        // mark provider id as stored
        providerIdSet.add(providerId);
      }

      // return messages sorted by receivedAt (oldest first)
      const allMessages = await storage.getMessagesByTempEmailId(id);
      allMessages.sort((a, b) => {
        const at = a.receivedAt ? new Date(a.receivedAt).getTime() : 0;
        const bt = b.receivedAt ? new Date(b.receivedAt).getTime() : 0;
        return at - bt;
      });
      res.json(allMessages);
    } catch (error) {
      console.error('Error fetching messages:', error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Server-Sent Events endpoint for live updates for a specific temp email
  app.get('/api/email/:id/stream', async (req, res) => {
    const { id } = req.params;
    const tempEmail = await storage.getTempEmail(id);
    if (!tempEmail) return res.status(404).end();

    // Set SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(': connected\n\n');

    let clients = sseClients.get(id);
    if (!clients) {
      clients = new Set();
      sseClients.set(id, clients);
    }
    clients.add(res);

    req.on('close', () => {
      clients && clients.delete(res);
    });
  });

  // Extend email timer (free users get 5 minutes, premium gets more)
  app.post("/api/email/:id/extend", async (req, res) => {
    try {
      const { id } = req.params;
      const tempEmail = await storage.getTempEmail(id);
      
      if (!tempEmail) {
        return res.status(404).json({ error: "Email not found" });
      }

      const extensionMinutes = tempEmail.isPremium ? 60 : 5; // Premium gets 1 hour, free gets 5 minutes
      const newExpiresAt = new Date(tempEmail.expiresAt);
      newExpiresAt.setMinutes(newExpiresAt.getMinutes() + extensionMinutes);

      const updated = await storage.updateTempEmail(id, { expiresAt: newExpiresAt });
      res.json(updated);
    } catch (error) {
      console.error('Error extending email:', error);
      res.status(500).json({ error: "Failed to extend email" });
    }
  });

  // Initiate SSLCommerz payment
  app.post("/api/payment/initiate", async (req, res) => {
    try {
      const { tempEmailId } = req.body;
      
      const tempEmail = await storage.getTempEmail(tempEmailId);
      if (!tempEmail) {
        return res.status(404).json({ error: "Email not found" });
      }

      const transactionId = `TEMP_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      
      // Create payment record
      await storage.createPayment({
        tempEmailId,
        transactionId,
        amount: "2.99",
        currency: "USD",
        status: "pending",
        paymentMethod: "sslcommerz",
      });

      // Prepare SSLCommerz payment data
      const paymentData = {
        store_id: process.env.SSLCOMMERZ_STORE_ID || "testbox",
        store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD || "qwerty",
        total_amount: 2.99,
        currency: "USD",
        tran_id: transactionId,
        success_url: `${req.protocol}://${req.get('host')}/api/payment/success`,
        fail_url: `${req.protocol}://${req.get('host')}/api/payment/fail`,
        cancel_url: `${req.protocol}://${req.get('host')}/api/payment/cancel`,
        ipn_url: `${req.protocol}://${req.get('host')}/api/payment/ipn`,
        cus_name: "Anonymous User",
        cus_email: tempEmail.email,
        cus_add1: "N/A",
        cus_city: "N/A",
        cus_country: "Bangladesh",
        cus_phone: "N/A",
        product_name: "24-Hour Premium Email",
        product_category: "service",
        product_profile: "general",
      };

      // Call SSLCommerz API
      const sslResponse = await initiateSSLCommerzPayment(paymentData);
      
      if (sslResponse.status === 'SUCCESS') {
        res.json({ 
          success: true, 
          redirectUrl: sslResponse.GatewayPageURL,
          transactionId 
        });
      } else {
        res.status(400).json({ error: "Payment initiation failed" });
      }
    } catch (error) {
      console.error('Error initiating payment:', error);
      res.status(500).json({ error: "Failed to initiate payment" });
    }
  });

  // Payment success callback
  app.post("/api/payment/success", async (req, res) => {
    try {
      const { tran_id, bank_tran_id } = req.body;
      
      // Validate payment with SSLCommerz
      const isValid = await validateSSLCommerzPayment(tran_id, bank_tran_id);
      
      if (isValid) {
        const payment = await storage.getPaymentByTransactionId(tran_id);
        if (payment) {
          // Update payment status
          await storage.updatePayment(payment.id, { status: "completed" });
          
          // Upgrade email to premium (24 hours)
          const expiresAt = new Date();
          expiresAt.setHours(expiresAt.getHours() + 24);
          
          await storage.updateTempEmail(payment.tempEmailId!, { 
            isPremium: true,
            expiresAt 
          });
        }
      }

      res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5000'}?payment=success`);
    } catch (error) {
      console.error('Error processing payment success:', error);
      res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5000'}?payment=error`);
    }
  });

  // Payment failure callback
  app.post("/api/payment/fail", async (req, res) => {
    try {
      const { tran_id } = req.body;
      const payment = await storage.getPaymentByTransactionId(tran_id);
      if (payment) {
        await storage.updatePayment(payment.id, { status: "failed" });
      }
      res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5000'}?payment=failed`);
    } catch (error) {
      console.error('Error processing payment failure:', error);
      res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5000'}?payment=error`);
    }
  });

  // Payment cancel callback
  app.post("/api/payment/cancel", async (req, res) => {
    try {
      const { tran_id } = req.body;
      const payment = await storage.getPaymentByTransactionId(tran_id);
      if (payment) {
        await storage.updatePayment(payment.id, { status: "cancelled" });
      }
      res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5000'}?payment=cancelled`);
    } catch (error) {
      console.error('Error processing payment cancellation:', error);
      res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5000'}?payment=error`);
    }
  });

  // Temp-Mail API helper functions
  // provider domain fetch is handled inline in the generation flow (Mail.tm)

  // Return latest message for a given email address (maps email -> tempEmail)
  app.get('/api/email/latest/:email', async (req, res) => {
    try {
      const { email } = req.params;
      const tempEmail = await storage.getTempEmailByEmail(email);
      if (!tempEmail) return res.status(404).json({ error: 'Email not found' });

      const messages = await storage.getMessagesByTempEmailId(tempEmail.id);
      if (!messages || messages.length === 0) return res.status(404).json({ error: 'No messages' });

      // return newest message
      messages.sort((a, b) => {
        const at = a.receivedAt ? new Date(a.receivedAt).getTime() : 0;
        const bt = b.receivedAt ? new Date(b.receivedAt).getTime() : 0;
        return bt - at;
      });
      res.json(messages[0]);
    } catch (err) {
      console.error('Error in latest message lookup', err);
      res.status(500).json({ error: 'Internal error' });
    }
  });

  // Forward a message: POST /api/message/:id/forward { to }
  app.post('/api/message/:id/forward', async (req, res) => {
    try {
      const { id } = req.params;
      const { to } = req.body;
      if (!to) return res.status(400).json({ error: 'Missing target email' });

      const msg = await storage.getMessage(id);
      if (!msg) return res.status(404).json({ error: 'Message not found' });

      // Determine SMTP configuration from env
      const smtpHost = process.env.SMTP_HOST;
      const smtpPort = Number(process.env.SMTP_PORT || 587);
      const smtpUser = process.env.SMTP_USER;
      const smtpPass = process.env.SMTP_PASS;
      const forwardFrom = process.env.FORWARD_FROM || smtpUser;

      if (!smtpHost || !smtpUser || !smtpPass) {
        // SMTP not configured: fall back to a simulated forward so UI behaves as expected.
        // This will mark the message as forwarded in memory, emit an SSE 'forward' event,
        // and return a successful response, allowing the client UX to work without SMTP.
        const stored = await storage.getMessage(id);
        if (stored) {
          // @ts-ignore - best-effort augmentation for demo
          stored.forwardedTo = to;
        }

        const clients = sseClients.get(msg.tempEmailId || '');
        if (clients && clients.size > 0) {
          const payload = JSON.stringify({ type: 'forward', messageId: id, to, simulated: true });
          for (const client of Array.from(clients)) {
            try {
              client.write(`event: forward\n`);
              client.write(`data: ${payload}\n\n`);
            } catch (e) {}
          }
        }

        return res.json({ success: true, forwardedTo: to, simulated: true });
      }

      // build transporter
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      // Compose forwarded message
      const subject = `Fwd: ${msg.subject || ''}`;
      const receivedAt = msg.receivedAt ? new Date(msg.receivedAt).toUTCString() : new Date().toUTCString();

      const textParts = [] as string[];
      textParts.push(`Forwarded message from ${msg.sender}`);
      textParts.push(`Received: ${receivedAt}`);
      textParts.push('');
      textParts.push(msg.textBody || '');

      let htmlBody = '';
      if (msg.htmlBody) {
        // wrap original html in a forwarding block
        htmlBody = `<div><p>Forwarded message from ${msg.sender} — Received: ${receivedAt}</p><hr/>${msg.htmlBody}</div>`;
      } else {
        htmlBody = `<div><p>Forwarded message from ${msg.sender} — Received: ${receivedAt}</p><hr/><pre style="white-space:pre-wrap">${(msg.textBody || '')}</pre></div>`;
      }

      const mailOptions = {
        from: forwardFrom,
        to,
        subject,
        text: textParts.join('\n'),
        html: htmlBody,
      };

      // Send mail
      const info = await transporter.sendMail(mailOptions);

      // Mark as forwarded in storage (best-effort)
      const stored = await storage.getMessage(id);
      if (stored) {
        // @ts-ignore
        stored.forwardedTo = to;
      }

      // Notify SSE clients about forward action
      const clients = sseClients.get(msg.tempEmailId || '');
      if (clients && clients.size > 0) {
        const payload = JSON.stringify({ type: 'forward', messageId: id, to, info });
        for (const client of Array.from(clients)) {
          try {
            client.write(`event: forward\n`);
            client.write(`data: ${payload}\n\n`);
          } catch (e) {}
        }
      }

      res.json({ success: true, forwardedTo: to, info });
    } catch (err: any) {
      console.error('Error forwarding message', err && err.stack ? err.stack : err);
      // Return error message to client for easier debugging in development.
      const message = (err && err.message) ? err.message : 'Internal error';
      res.status(500).json({ error: message });
    }
  });

  // Delete a message
  app.delete('/api/message/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const msg = await storage.getMessage(id);
      if (!msg) return res.status(404).json({ error: 'Message not found' });

      const ok = await storage.deleteMessage(id);
      if (!ok) return res.status(500).json({ error: 'Failed to delete' });

      // Notify SSE clients about deletion
      const clients = sseClients.get(msg.tempEmailId || '');
      if (clients && clients.size > 0) {
        const payload = JSON.stringify({ type: 'delete', messageId: id });
        for (const client of Array.from(clients)) {
          try {
            client.write(`event: delete\n`);
            client.write(`data: ${payload}\n\n`);
          } catch (e) {}
        }
      }

      res.json({ success: true });
    } catch (err) {
      console.error('Error deleting message', err);
      res.status(500).json({ error: 'Internal error' });
    }
  });

  // message fetching is now handled by Mail.tm integration in the route above.

  // SSLCommerz helper functions
  async function initiateSSLCommerzPayment(paymentData: any) {
    try {
      const formData = new URLSearchParams();
      Object.keys(paymentData).forEach(key => {
        formData.append(key, paymentData[key]);
      });

      const response = await fetch('https://sandbox.sslcommerz.com/gwprocess/v4/api.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData
      });

      return await response.json();
    } catch (error) {
      console.error('Error initiating SSLCommerz payment:', error);
      throw error;
    }
  }

  async function validateSSLCommerzPayment(tranId: string, bankTranId: string) {
    try {
      const formData = new URLSearchParams();
      formData.append('store_id', process.env.SSLCOMMERZ_STORE_ID || "testbox");
      formData.append('store_passwd', process.env.SSLCOMMERZ_STORE_PASSWORD || "qwerty");
      formData.append('tran_id', tranId);

      const response = await fetch('https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData
      });

      const result = await response.json();
      return result.status === 'VALID';
    } catch (error) {
      console.error('Error validating SSLCommerz payment:', error);
      return false;
    }
  }

  const httpServer = createServer(app);

  // Background poller: periodically fetch provider messages for all temp emails we have tokens for
  const POLL_INTERVAL = Number(process.env.POLL_INTERVAL_MS || 5000);
  async function pollProviderMessages() {
    try {
      const apiBase = process.env.MAILTM_BASE || 'https://api.mail.tm';

      for (const entry of Array.from(mailTokens.entries())) {
        const tempEmailId = entry[0];
        const token = entry[1];
        try {
          const messagesResp = await fetch(`${apiBase}/messages`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (!messagesResp.ok) continue;
          const messagesJson = await messagesResp.json();
          const providerMessages = Array.isArray(messagesJson) ? messagesJson : (messagesJson['hydra:member'] || []);

          // get or create provider id set for this temp email
          let providerIdSet = mailMessageIds.get(tempEmailId);
          if (!providerIdSet) {
            providerIdSet = new Set<string>();
            mailMessageIds.set(tempEmailId, providerIdSet);
          }

          for (const apiMessage of providerMessages) {
            const providerId = apiMessage.id;
            if (!providerId) continue;
            if (providerIdSet.has(providerId)) continue;

            const sender = (apiMessage.from && (apiMessage.from.name ? `${apiMessage.from.name} <${apiMessage.from.address}>` : apiMessage.from.address)) || 'unknown@unknown';
            const subject = apiMessage.subject || '(no subject)';
            const textBody = apiMessage.text || apiMessage.intro || '';
            const rawHtml = apiMessage.html || null;

            const safeHtml = rawHtml ? sanitizeHtml(rawHtml, {
              allowedTags: sanitizeHtml.defaults.allowedTags.concat([ 'img' ]),
              allowedAttributes: {
                a: [ 'href', 'name', 'target', 'rel' ],
                img: [ 'src', 'alt', 'title', 'width', 'height' ],
                '*': [ 'class', 'id', 'style' ],
              },
              transformTags: {
                'a': (tagName: any, attribs: any) => {
                  if (attribs && attribs.href && attribs.href.startsWith('javascript:')) {
                    return { tagName: 'span', attribs: {}, text: attribs.href };
                  }
                  return { tagName: 'a', attribs: { ...attribs, rel: 'noreferrer noopener', target: '_blank' } };
                }
              }
            }) : null;

            const created = await storage.createMessage({
              tempEmailId,
              sender,
              subject,
              textBody,
              htmlBody: safeHtml || undefined,
            });

            providerIdSet.add(providerId);

            // Notify SSE clients if any
            const clients = sseClients.get(tempEmailId);
            if (clients && clients.size > 0) {
              const payload = JSON.stringify(created);
              for (const client of Array.from(clients)) {
                  try {
                    client.write(`event: message\n`);
                    client.write(`data: ${payload}\n\n`);
                  } catch (e) {
                    // ignore write errors
                  }
                }
            }
          }
        } catch (e) {
          // ignore per-email errors so poller continues
          console.error('Poller error for tempEmail', tempEmailId, e);
        }
      }
    } catch (err) {
      console.error('Poller top-level error', err);
    }
  }

  // Start poller
  const poller = setInterval(pollProviderMessages, POLL_INTERVAL);

  // Clean up on server close
  httpServer.on('close', () => {
    clearInterval(poller);
    sseClients.clear();
  });
  return httpServer;
}
