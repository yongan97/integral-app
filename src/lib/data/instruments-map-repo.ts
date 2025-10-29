import { db } from "@/db";
import { instrumentsMap, type InstrumentMap, type NewInstrumentMap } from "@/db/schema";
import { eq, and } from "drizzle-orm";

/**
 * Repository para gestión de instrumentos
 */
export const instrumentsMapRepo = {
  /**
   * Obtiene todos los instrumentos
   */
  async getAll(): Promise<InstrumentMap[]> {
    return db.query.instrumentsMap.findMany();
  },

  /**
   * Obtiene un instrumento por key
   */
  async getByKey(instrumentKey: string): Promise<InstrumentMap | undefined> {
    return db.query.instrumentsMap.findFirst({
      where: eq(instrumentsMap.instrumentKey, instrumentKey),
    });
  },

  /**
   * Obtiene un instrumento por symbol y market
   */
  async getBySymbolAndMarket(
    symbol: string,
    market: string
  ): Promise<InstrumentMap | undefined> {
    return db.query.instrumentsMap.findFirst({
      where: and(eq(instrumentsMap.symbol, symbol), eq(instrumentsMap.market, market)),
    });
  },

  /**
   * Obtiene un instrumento por ISIN
   */
  async getByIsin(isin: string): Promise<InstrumentMap | undefined> {
    return db.query.instrumentsMap.findFirst({
      where: eq(instrumentsMap.isin, isin),
    });
  },

  /**
   * Crea un nuevo instrumento
   */
  async create(data: NewInstrumentMap): Promise<InstrumentMap> {
    const [instrument] = await db.insert(instrumentsMap).values(data).returning();
    return instrument;
  },

  /**
   * Crea múltiples instrumentos
   */
  async createMany(data: NewInstrumentMap[]): Promise<InstrumentMap[]> {
    if (data.length === 0) return [];
    return db.insert(instrumentsMap).values(data).returning();
  },

  /**
   * Actualiza un instrumento
   */
  async update(instrumentKey: string, data: Partial<NewInstrumentMap>): Promise<InstrumentMap> {
    const [instrument] = await db
      .update(instrumentsMap)
      .set(data)
      .where(eq(instrumentsMap.instrumentKey, instrumentKey))
      .returning();
    return instrument;
  },

  /**
   * Crea o actualiza un instrumento (upsert)
   */
  async upsert(data: NewInstrumentMap): Promise<InstrumentMap> {
    const existing = await this.getByKey(data.instrumentKey);

    if (existing) {
      return this.update(data.instrumentKey, data);
    } else {
      return this.create(data);
    }
  },

  /**
   * Elimina un instrumento
   */
  async delete(instrumentKey: string): Promise<void> {
    await db.delete(instrumentsMap).where(eq(instrumentsMap.instrumentKey, instrumentKey));
  },
};
