import { type TempEmail, type InsertTempEmail, type Message, type InsertMessage, type Payment, type InsertPayment } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Temp Email operations
  createTempEmail(email: InsertTempEmail): Promise<TempEmail>;
  getTempEmail(id: string): Promise<TempEmail | undefined>;
  getTempEmailByEmail(email: string): Promise<TempEmail | undefined>;
  updateTempEmail(id: string, updates: Partial<TempEmail>): Promise<TempEmail | undefined>;
  deleteTempEmail(id: string): Promise<boolean>;
  
  // Message operations
  createMessage(message: InsertMessage): Promise<Message>;
  getMessagesByTempEmailId(tempEmailId: string): Promise<Message[]>;
  deleteMessage(id: string): Promise<boolean>;
  
  // Payment operations
  createPayment(payment: InsertPayment): Promise<Payment>;
  getPayment(id: string): Promise<Payment | undefined>;
  getPaymentByTransactionId(transactionId: string): Promise<Payment | undefined>;
  updatePayment(id: string, updates: Partial<Payment>): Promise<Payment | undefined>;
}

export class MemStorage implements IStorage {
  private tempEmails: Map<string, TempEmail>;
  private messages: Map<string, Message>;
  private payments: Map<string, Payment>;

  constructor() {
    this.tempEmails = new Map();
    this.messages = new Map();
    this.payments = new Map();
  }

  // Temp Email operations
  async createTempEmail(insertTempEmail: InsertTempEmail): Promise<TempEmail> {
    const id = randomUUID();
    const tempEmail: TempEmail = {
      id,
      email: insertTempEmail.email,
      emailHash: insertTempEmail.emailHash,
      expiresAt: insertTempEmail.expiresAt,
      isPremium: insertTempEmail.isPremium ?? false,
      createdAt: new Date(),
    };
    this.tempEmails.set(id, tempEmail);
    return tempEmail;
  }

  async getTempEmail(id: string): Promise<TempEmail | undefined> {
    return this.tempEmails.get(id);
  }

  async getTempEmailByEmail(email: string): Promise<TempEmail | undefined> {
    return Array.from(this.tempEmails.values()).find(te => te.email === email);
  }

  async updateTempEmail(id: string, updates: Partial<TempEmail>): Promise<TempEmail | undefined> {
    const existing = this.tempEmails.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    this.tempEmails.set(id, updated);
    return updated;
  }

  async deleteTempEmail(id: string): Promise<boolean> {
    return this.tempEmails.delete(id);
  }

  // Message operations
  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      id,
  tempEmailId: insertMessage.tempEmailId ?? null,
  sender: insertMessage.sender ?? null,
  subject: insertMessage.subject ?? null,
  textBody: insertMessage.textBody ?? null,
  htmlBody: insertMessage.htmlBody ?? null,
      receivedAt: new Date(),
    };
    this.messages.set(id, message);
    return message;
  }

  async getMessagesByTempEmailId(tempEmailId: string): Promise<Message[]> {
    return Array.from(this.messages.values()).filter(m => m.tempEmailId === tempEmailId);
  }

  async getMessage(id: string): Promise<Message | undefined> {
    return this.messages.get(id);
  }

  async deleteMessage(id: string): Promise<boolean> {
    return this.messages.delete(id);
  }

  // Payment operations
  async createPayment(insertPayment: InsertPayment): Promise<Payment> {
    const id = randomUUID();
    const payment: Payment = {
      id,
  tempEmailId: insertPayment.tempEmailId ?? null,
  transactionId: insertPayment.transactionId ?? null,
  amount: insertPayment.amount ?? null,
  currency: insertPayment.currency ?? "USD",
  status: insertPayment.status ?? null,
  paymentMethod: insertPayment.paymentMethod ?? null,
      createdAt: new Date(),
    };
    this.payments.set(id, payment);
    return payment;
  }

  async getPayment(id: string): Promise<Payment | undefined> {
    return this.payments.get(id);
  }

  async getPaymentByTransactionId(transactionId: string): Promise<Payment | undefined> {
    return Array.from(this.payments.values()).find(p => p.transactionId === transactionId);
  }

  async updatePayment(id: string, updates: Partial<Payment>): Promise<Payment | undefined> {
    const existing = this.payments.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    this.payments.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
