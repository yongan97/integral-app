import { db } from "@/db";
import { holdings, type Holding, type NewHolding } from "@/db/schema";
import { eq, and } from "drizzle-orm";

/**
 * Repository para gestión de holdings (tenencias)
 */
export const holdingsRepo = {
  /**
   * Obtiene holdings de una cuenta
   */
  async getByAccountId(accountId: string): Promise<Holding[]> {
    return db.query.holdings.findMany({
      where: eq(holdings.accountId, accountId),
    });
  },

  /**
   * Obtiene un holding específico por cuenta y ticker
   */
  async getByAccountAndTicker(
    accountId: string,
    ticker: string
  ): Promise<Holding | undefined> {
    return db.query.holdings.findFirst({
      where: and(eq(holdings.accountId, accountId), eq(holdings.ticker, ticker.toUpperCase())),
    });
  },

  /**
   * Obtiene todos los holdings de un usuario (a través de sus cuentas)
   */
  async getAllByUserId(userId: string): Promise<Holding[]> {
    // TODO: Implementar join con accounts cuando se defina la relación en el schema
    // Por ahora retornar array vacío o implementar query manual
    return [];
  },

  /**
   * Crea o actualiza un holding
   */
  async upsert(data: NewHolding): Promise<Holding> {
    const existing = await this.getByAccountAndTicker(data.accountId, data.ticker);

    if (existing) {
      // Update
      const [updated] = await db
        .update(holdings)
        .set({
          ...data,
          lastUpdated: new Date(),
        })
        .where(eq(holdings.id, existing.id))
        .returning();
      return updated;
    } else {
      // Insert
      const [created] = await db.insert(holdings).values(data).returning();
      return created;
    }
  },

  /**
   * Actualiza precio actual de un holding
   */
  async updateCurrentPrice(id: string, currentPrice: string): Promise<Holding> {
    const [holding] = await db
      .update(holdings)
      .set({
        currentPrice,
        lastUpdated: new Date(),
      })
      .where(eq(holdings.id, id))
      .returning();
    return holding;
  },

  /**
   * Elimina un holding
   */
  async delete(id: string): Promise<void> {
    await db.delete(holdings).where(eq(holdings.id, id));
  },

  /**
   * Elimina holdings con cantidad 0
   */
  async deleteZeroQuantity(accountId: string): Promise<void> {
    const accountHoldings = await this.getByAccountId(accountId);
    const toDelete = accountHoldings.filter((h) => parseFloat(h.quantity) === 0);

    for (const holding of toDelete) {
      await this.delete(holding.id);
    }
  },
};
