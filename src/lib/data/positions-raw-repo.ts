import { db } from "@/db";
import { positionsRaw, type PositionRaw, type NewPositionRaw } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

/**
 * Repository para gestión de posiciones raw
 */
export const positionsRawRepo = {
  /**
   * Obtiene posiciones raw de un archivo
   */
  async getByFileId(fileId: number): Promise<PositionRaw[]> {
    const results = await db.query.positionsRaw.findMany({
      where: eq(positionsRaw.fileId, fileId),
      orderBy: [positionsRaw.rowIndex],
    });
    return results as PositionRaw[];
  },

  /**
   * Obtiene una posición raw por ID
   */
  async getById(id: number): Promise<PositionRaw | undefined> {
    const result = await db.query.positionsRaw.findFirst({
      where: eq(positionsRaw.id, id),
    });
    return result as PositionRaw | undefined;
  },

  /**
   * Crea una nueva posición raw
   */
  async create(data: NewPositionRaw): Promise<PositionRaw> {
    const [position] = await db.insert(positionsRaw).values(data).returning();
    return position as PositionRaw;
  },

  /**
   * Crea múltiples posiciones raw
   */
  async createMany(data: NewPositionRaw[]): Promise<PositionRaw[]> {
    if (data.length === 0) return [];
    const results = await db.insert(positionsRaw).values(data).returning();
    return results as PositionRaw[];
  },

  /**
   * Elimina posiciones raw de un archivo
   */
  async deleteByFileId(fileId: number): Promise<void> {
    await db.delete(positionsRaw).where(eq(positionsRaw.fileId, fileId));
  },

  /**
   * Elimina una posición raw
   */
  async delete(id: number): Promise<void> {
    await db.delete(positionsRaw).where(eq(positionsRaw.id, id));
  },

  /**
   * Cuenta posiciones raw de un archivo
   */
  async countByFileId(fileId: number): Promise<number> {
    const results = await db.query.positionsRaw.findMany({
      where: eq(positionsRaw.fileId, fileId),
    });
    return results.length;
  },
};
