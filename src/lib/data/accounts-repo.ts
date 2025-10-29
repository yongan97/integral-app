import { db } from "@/db";
import { accounts, type Account, type NewAccount } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

/**
 * Repository para gestión de cuentas
 */
export const accountsRepo = {
  /**
   * Obtiene todas las cuentas de un usuario
   */
  async getByUserId(userId: string): Promise<Account[]> {
    return db.query.accounts.findMany({
      where: eq(accounts.userId, userId),
      orderBy: [desc(accounts.createdAt)],
    });
  },

  /**
   * Obtiene una cuenta por ID
   */
  async getById(id: string): Promise<Account | undefined> {
    return db.query.accounts.findFirst({
      where: eq(accounts.id, id),
    });
  },

  /**
   * Crea una nueva cuenta
   */
  async create(data: NewAccount): Promise<Account> {
    const [account] = await db.insert(accounts).values(data).returning();
    return account;
  },

  /**
   * Actualiza una cuenta
   */
  async update(id: string, data: Partial<NewAccount>): Promise<Account> {
    const [account] = await db
      .update(accounts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(accounts.id, id))
      .returning();
    return account;
  },

  /**
   * Elimina una cuenta
   */
  async delete(id: string): Promise<void> {
    await db.delete(accounts).where(eq(accounts.id, id));
  },

  /**
   * Cuenta el total de cuentas de un usuario
   */
  async countByUserId(userId: string): Promise<number> {
    const result = await db.query.accounts.findMany({
      where: eq(accounts.userId, userId),
    });
    return result.length;
  },
};
