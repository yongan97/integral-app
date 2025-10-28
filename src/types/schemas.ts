import { z } from 'zod';

export const InstrumentCategorySchema = z.enum([
  'BONO',
  'ACCION', 
  'CEDEAR',
  'FONDO',
  'ON',
  'CASH',
  'OTRO'
]);

export const HoldingSchema = z.object({
  id: z.string(),
  asOfDate: z.date(),
  instrumentId: z.string().optional(),
  ticker: z.string(),
  name: z.string(),
  category: InstrumentCategorySchema,
  quantity: z.number(),
  price: z.number(),
  currency: z.string(),
  marketValue: z.number(),
  institutionId: z.string(),
});

export const TransactionTypeSchema = z.enum([
  'BUY',        // Compra de instrumento
  'SELL',       // Venta de instrumento
  'DIV',        // Dividendo
  'COUPON',     // Renta/cupón de bono
  'FEE',        // Comisión/gasto
  'DEPOSIT',    // Depósito de efectivo
  'WITHDRAWAL', // Retiro de efectivo
  'FX',         // Operación de cambio de moneda
]);

export const TransactionSchema = z.object({
  id: z.string(),
  tradeDate: z.date(),
  settleDate: z.date().optional(),
  type: TransactionTypeSchema,
  ticker: z.string().optional(), // Optional for DEPOSIT/WITHDRAWAL/FEE
  quantity: z.number().optional(), // Optional for DIV/COUPON/FEE/DEPOSIT/WITHDRAWAL
  price: z.number().optional(), // Optional for DIV/COUPON/FEE/DEPOSIT/WITHDRAWAL
  fees: z.number().optional(),
  currency: z.string(),
  amount: z.number(), // Net amount (positive = inflow, negative = outflow)
  institutionId: z.string(),
  documentId: z.string().optional(), // Reference to source document
  description: z.string().optional(), // Additional description
  hash: z.string().optional(), // For deduplication
});

export const CashflowSchema = z.object({
  id: z.string(),
  date: z.date(),
  amount: z.number(),
  currency: z.string(),
  label: z.string(),
  transactionId: z.string().optional(), // Reference to originating transaction
  institutionId: z.string().optional(),
  documentId: z.string().optional(),
});

export const DocumentSchema = z.object({
  id: z.string(),
  fileName: z.string(),
  bytes: z.instanceof(ArrayBuffer).optional(),
  text: z.string().optional(),
  institutionId: z.string(),
  kind: z.enum(['PORTFOLIO', 'STATEMENT']),
  importedAt: z.date(),
});

export const InstitutionSchema = z.object({
  id: z.string(),
  name: z.string(),
  parserKey: z.string(),
});

export const SnapshotSchema = z.object({
  id: z.string(),
  date: z.date(),
  totalsByCategory: z.record(InstrumentCategorySchema, z.number()),
  mvTotal: z.number(),
  baseCurrency: z.string(),
});

export const SettingsSchema = z.object({
  id: z.string(),
  key: z.string(),
  value: z.string(),
});

// Export inferred types
export type InstrumentCategory = z.infer<typeof InstrumentCategorySchema>;
export type TransactionType = z.infer<typeof TransactionTypeSchema>;
export type Holding = z.infer<typeof HoldingSchema>;
export type Transaction = z.infer<typeof TransactionSchema>;
export type Cashflow = z.infer<typeof CashflowSchema>;
export type Document = z.infer<typeof DocumentSchema>;
export type Institution = z.infer<typeof InstitutionSchema>;
export type Snapshot = z.infer<typeof SnapshotSchema>;
export type Settings = z.infer<typeof SettingsSchema>;