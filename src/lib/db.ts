import Dexie, { Table } from 'dexie';
import type { 
  Holding, 
  Transaction, 
  Cashflow, 
  Document, 
  Institution, 
  Snapshot, 
  Settings 
} from '@/types/schemas';

export class PortfolioDatabase extends Dexie {
  // Tables
  holdings!: Table<Holding>;
  transactions!: Table<Transaction>;
  cashflows!: Table<Cashflow>;
  documents!: Table<Document>;
  institutions!: Table<Institution>;
  snapshots!: Table<Snapshot>;
  settings!: Table<Settings>;

  constructor() {
    super('PortfolioDatabase');

    this.version(1).stores({
      // Holdings: índices por fecha, ticker, categoría, institución
      holdings: 'id, asOfDate, ticker, category, institutionId, [ticker+asOfDate], [category+institutionId]',

      // Transactions: índices por fechas, ticker, institución, tipo, hash
      transactions: 'id, tradeDate, settleDate, ticker, type, institutionId, documentId, hash, [ticker+tradeDate], [institutionId+tradeDate], [type+institutionId], [hash+institutionId]',

      // Cashflows: índices por fecha, moneda, institución, transacción
      cashflows: 'id, date, currency, institutionId, documentId, transactionId, [date+currency], [institutionId+date]',

      // Documents: índices por institución, tipo y fecha de importación
      documents: 'id, fileName, institutionId, kind, importedAt, [institutionId+kind], [kind+importedAt]',

      // Institutions: índice por parser key
      institutions: 'id, name, parserKey',

      // Snapshots: índices por fecha y moneda base
      snapshots: 'id, date, baseCurrency, [date+baseCurrency]',

      // Settings: índice por key para búsquedas rápidas
      settings: 'id, key'
    });

    // Hooks para mantener consistencia de datos
    this.holdings.hook('creating', (primKey, obj, trans) => {
      obj.id = obj.id || crypto.randomUUID();
    });

    this.transactions.hook('creating', (primKey, obj, trans) => {
      obj.id = obj.id || crypto.randomUUID();
    });

    this.cashflows.hook('creating', (primKey, obj, trans) => {
      obj.id = obj.id || crypto.randomUUID();
    });

    this.documents.hook('creating', (primKey, obj, trans) => {
      obj.id = obj.id || crypto.randomUUID();
      obj.importedAt = obj.importedAt || new Date();
    });

    this.institutions.hook('creating', (primKey, obj, trans) => {
      obj.id = obj.id || crypto.randomUUID();
    });

    this.snapshots.hook('creating', (primKey, obj, trans) => {
      obj.id = obj.id || crypto.randomUUID();
    });

    this.settings.hook('creating', (primKey, obj, trans) => {
      obj.id = obj.id || crypto.randomUUID();
    });
  }

  // Método para limpiar toda la base de datos
  async clearAll() {
    await Promise.all([
      this.holdings.clear(),
      this.transactions.clear(),
      this.cashflows.clear(),
      this.documents.clear(),
      this.institutions.clear(),
      this.snapshots.clear(),
      this.settings.clear(),
    ]);
  }

  // Método para obtener estadísticas de la base de datos
  async getStats() {
    const [holdingsCount, transactionsCount, cashflowsCount, documentsCount, institutionsCount, snapshotsCount] = await Promise.all([
      this.holdings.count(),
      this.transactions.count(),
      this.cashflows.count(),
      this.documents.count(),
      this.institutions.count(),
      this.snapshots.count(),
    ]);

    return {
      holdings: holdingsCount,
      transactions: transactionsCount,
      cashflows: cashflowsCount,
      documents: documentsCount,
      institutions: institutionsCount,
      snapshots: snapshotsCount,
    };
  }
}

// Singleton instance
export const db = new PortfolioDatabase();