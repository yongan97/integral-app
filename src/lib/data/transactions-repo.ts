import { db } from "@/db";
import { transactions, type Transaction, type NewTransaction } from "@/db/schema";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";

/**
 * Repository para gestión de transacciones
 */
export const transactionsRepo = {
  /**
   * Obtiene transacciones de una cuenta
   */
  async getByAccountId(
    accountId: string,
    options?: {
      fromDate?: Date;
      toDate?: Date;
      limit?: number;
    }
  ): Promise<Transaction[]> {
    const conditions = [eq(transactions.accountId, accountId)];

    if (options?.fromDate) {
      conditions.push(gte(transactions.date, options.fromDate));
    }

    if (options?.toDate) {
      conditions.push(lte(transactions.date, options.toDate));
    }

    return db.query.transactions.findMany({
      where: and(...conditions),
      orderBy: [desc(transactions.date)],
      limit: options?.limit || 1000,
    });
  },

  /**
   * Obtiene una transacción por ID
   */
  async getById(id: string): Promise<Transaction | undefined> {
    return db.query.transactions.findFirst({
      where: eq(transactions.id, id),
    });
  },

  /**
   * Crea una nueva transacción
   */
  async create(data: NewTransaction): Promise<Transaction> {
    const [transaction] = await db.insert(transactions).values(data).returning();
    return transaction;
  },

  /**
   * Crea múltiples transacciones
   */
  async createMany(data: NewTransaction[]): Promise<Transaction[]> {
    if (data.length === 0) return [];
    return db.insert(transactions).values(data).returning();
  },

  /**
   * Actualiza una transacción
   */
  async update(id: string, data: Partial<NewTransaction>): Promise<Transaction> {
    const [transaction] = await db
      .update(transactions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(transactions.id, id))
      .returning();
    return transaction;
  },

  /**
   * Elimina una transacción
   */
  async delete(id: string): Promise<void> {
    await db.delete(transactions).where(eq(transactions.id, id));
  },

  /**
   * Cuenta transacciones de una cuenta
   */
  async countByAccountId(accountId: string): Promise<number> {
    const result = await db.query.transactions.findMany({
      where: eq(transactions.accountId, accountId),
    });
    return result.length;
  },

  /**
   * Obtiene transacciones por ticker
   */
  async getByTicker(ticker: string, accountId?: string): Promise<Transaction[]> {
    const conditions = [eq(transactions.ticker, ticker.toUpperCase())];

    if (accountId) {
      conditions.push(eq(transactions.accountId, accountId));
    }

    return db.query.transactions.findMany({
      where: and(...conditions),
      orderBy: [desc(transactions.date)],
    });
  },
};
