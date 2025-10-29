import { db } from "@/db";
import {
  positionsNormalized,
  type PositionNormalized,
  type NewPositionNormalized,
} from "@/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";

/**
 * Repository para gestión de posiciones normalizadas
 */
export const positionsNormalizedRepo = {
  /**
   * Obtiene posiciones normalizadas de un archivo
   */
  async getByFileId(fileId: number): Promise<PositionNormalized[]> {
    return db.query.positionsNormalized.findMany({
      where: eq(positionsNormalized.fileId, fileId),
      orderBy: [desc(positionsNormalized.createdAt)],
    });
  },

  /**
   * Obtiene una posición normalizada por ID
   */
  async getById(id: number): Promise<PositionNormalized | undefined> {
    return db.query.positionsNormalized.findFirst({
      where: eq(positionsNormalized.id, id),
    });
  },

  /**
   * Obtiene posiciones por instrument key
   */
  async getByInstrumentKey(instrumentKey: string): Promise<PositionNormalized[]> {
    return db.query.positionsNormalized.findMany({
      where: eq(positionsNormalized.instrumentKey, instrumentKey),
      orderBy: [desc(positionsNormalized.createdAt)],
    });
  },

  /**
   * Obtiene posiciones por symbol y market
   */
  async getBySymbolAndMarket(symbol: string, market: string): Promise<PositionNormalized[]> {
    return db.query.positionsNormalized.findMany({
      where: and(
        eq(positionsNormalized.symbol, symbol),
        eq(positionsNormalized.market, market)
      ),
      orderBy: [desc(positionsNormalized.createdAt)],
    });
  },

  /**
   * Obtiene todas las posiciones (sin filtros)
   */
  async getAll(): Promise<PositionNormalized[]> {
    return db.query.positionsNormalized.findMany({
      orderBy: [desc(positionsNormalized.createdAt)],
    });
  },

  /**
   * Obtiene posiciones consolidadas agrupadas por instrument key
   */
  async getConsolidated(): Promise<
    {
      instrumentKey: string;
      symbol: string | null;
      market: string | null;
      currency: string;
      totalQty: string;
      avgPrice: string | null;
      positionCount: number;
    }[]
  > {
    const results = await db
      .select({
        instrumentKey: positionsNormalized.instrumentKey,
        symbol: positionsNormalized.symbol,
        market: positionsNormalized.market,
        currency: positionsNormalized.currency,
        totalQty: sql<string>`SUM(${positionsNormalized.qty})::text`,
        avgPrice: sql<string>`AVG(${positionsNormalized.price})::text`,
        positionCount: sql<number>`COUNT(*)::int`,
      })
      .from(positionsNormalized)
      .groupBy(
        positionsNormalized.instrumentKey,
        positionsNormalized.symbol,
        positionsNormalized.market,
        positionsNormalized.currency
      );

    return results;
  },

  /**
   * Crea una nueva posición normalizada
   */
  async create(data: NewPositionNormalized): Promise<PositionNormalized> {
    const [position] = await db.insert(positionsNormalized).values(data).returning();
    return position;
  },

  /**
   * Crea múltiples posiciones normalizadas
   */
  async createMany(data: NewPositionNormalized[]): Promise<PositionNormalized[]> {
    if (data.length === 0) return [];
    return db.insert(positionsNormalized).values(data).returning();
  },

  /**
   * Actualiza una posición normalizada
   */
  async update(id: number, data: Partial<NewPositionNormalized>): Promise<PositionNormalized> {
    const [position] = await db
      .update(positionsNormalized)
      .set(data)
      .where(eq(positionsNormalized.id, id))
      .returning();
    return position;
  },

  /**
   * Elimina posiciones normalizadas de un archivo
   */
  async deleteByFileId(fileId: number): Promise<void> {
    await db.delete(positionsNormalized).where(eq(positionsNormalized.fileId, fileId));
  },

  /**
   * Elimina una posición normalizada
   */
  async delete(id: number): Promise<void> {
    await db.delete(positionsNormalized).where(eq(positionsNormalized.id, id));
  },

  /**
   * Cuenta posiciones normalizadas de un archivo
   */
  async countByFileId(fileId: number): Promise<number> {
    const result = await db.query.positionsNormalized.findMany({
      where: eq(positionsNormalized.fileId, fileId),
    });
    return result.length;
  },
};
