import { db } from "@/db";
import { files, type File, type NewFile } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

/**
 * Repository para gestión de archivos
 */
export const filesRepo = {
  /**
   * Obtiene todos los archivos
   */
  async getAll(options?: { includeDisabled?: boolean }): Promise<File[]> {
    const conditions = options?.includeDisabled ? undefined : eq(files.enabled, true);

    return db.query.files.findMany({
      where: conditions,
      orderBy: [desc(files.uploadedAt)],
    });
  },

  /**
   * Obtiene un archivo por ID
   */
  async getById(id: number): Promise<File | undefined> {
    return db.query.files.findFirst({
      where: eq(files.id, id),
    });
  },

  /**
   * Obtiene un archivo por hash
   */
  async getByHash(hash: string): Promise<File | undefined> {
    return db.query.files.findFirst({
      where: eq(files.hash, hash),
    });
  },

  /**
   * Crea un nuevo archivo
   */
  async create(data: NewFile): Promise<File> {
    const [file] = await db.insert(files).values(data).returning();
    return file;
  },

  /**
   * Actualiza un archivo
   */
  async update(id: number, data: Partial<NewFile>): Promise<File> {
    const [file] = await db.update(files).set(data).where(eq(files.id, id)).returning();
    return file;
  },

  /**
   * Deshabilita un archivo (soft delete)
   */
  async disable(id: number): Promise<File> {
    return this.update(id, { enabled: false });
  },

  /**
   * Habilita un archivo
   */
  async enable(id: number): Promise<File> {
    return this.update(id, { enabled: true });
  },

  /**
   * Elimina un archivo permanentemente
   */
  async delete(id: number): Promise<void> {
    await db.delete(files).where(eq(files.id, id));
  },

  /**
   * Cuenta archivos habilitados
   */
  async count(): Promise<number> {
    const result = await db.query.files.findMany({
      where: eq(files.enabled, true),
    });
    return result.length;
  },
};
