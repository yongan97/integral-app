import {
  pgTable,
  serial,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  numeric,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================================================
// Files Table
// ============================================================================

export const files = pgTable(
  "files",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    hash: text("hash").notNull().unique(),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).defaultNow().notNull(),
    enabled: boolean("enabled").default(true).notNull(),
    storageKey: text("storage_key"),
  },
  (table) => ({
    hashIdx: index("files_hash_idx").on(table.hash),
  })
);

export const insertFileSchema = createInsertSchema(files, {
  name: z.string().min(1, "File name is required"),
  hash: z.string().min(1, "File hash is required"),
  mime: z.string().min(1, "MIME type is required"),
  size: z.number().positive("File size must be positive"),
  storageKey: z.string().optional(),
});
export const selectFileSchema = createSelectSchema(files);
export type File = z.infer<typeof selectFileSchema>;
export type NewFile = z.infer<typeof insertFileSchema>;

// ============================================================================
// Positions Raw Table
// ============================================================================

export const positionsRaw = pgTable("positions_raw", {
  id: serial("id").primaryKey(),
  fileId: integer("file_id")
    .notNull()
    .references(() => files.id, { onDelete: "cascade" }),
  rowIndex: integer("row_index").notNull(),
  jsonRaw: jsonb("json_raw").notNull(),
  parsedAt: timestamp("parsed_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertPositionRawSchema = createInsertSchema(positionsRaw, {
  fileId: z.number().positive("File ID is required"),
  rowIndex: z.number().nonnegative("Row index must be non-negative"),
  jsonRaw: z.record(z.string(), z.unknown()).or(z.array(z.unknown())),
});
export const selectPositionRawSchema = createSelectSchema(positionsRaw);
export type PositionRaw = z.infer<typeof selectPositionRawSchema>;
export type NewPositionRaw = z.infer<typeof insertPositionRawSchema>;

// ============================================================================
// Instruments Map Table
// ============================================================================

export const instrumentsMap = pgTable("instruments_map", {
  instrumentKey: text("instrument_key").primaryKey(),
  symbol: text("symbol").notNull(),
  market: text("market").notNull(),
  isin: text("isin"),
  currency: text("currency").notNull(),
});

export const insertInstrumentMapSchema = createInsertSchema(instrumentsMap, {
  instrumentKey: z.string().min(1, "Instrument key is required"),
  symbol: z.string().min(1, "Symbol is required"),
  market: z.string().min(1, "Market is required"),
  isin: z.string().optional(),
  currency: z.string().min(1, "Currency is required"),
});
export const selectInstrumentMapSchema = createSelectSchema(instrumentsMap);
export type InstrumentMap = z.infer<typeof selectInstrumentMapSchema>;
export type NewInstrumentMap = z.infer<typeof insertInstrumentMapSchema>;

// ============================================================================
// Positions Normalized Table
// ============================================================================

export const positionsNormalized = pgTable(
  "positions_normalized",
  {
    id: serial("id").primaryKey(),
    fileId: integer("file_id")
      .notNull()
      .references(() => files.id, { onDelete: "cascade" }),
    instrumentKey: text("instrument_key")
      .notNull()
      .references(() => instrumentsMap.instrumentKey, { onDelete: "restrict" }),
    symbol: text("symbol"),
    market: text("market"),
    isin: text("isin"),
    qty: numeric("qty", { precision: 20, scale: 8 }).notNull(),
    price: numeric("price", { precision: 20, scale: 8 }),
    currency: text("currency").notNull(),
    asOfDate: timestamp("as_of_date", { withTimezone: true }),
    sourceRowRef: text("source_row_ref"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    fileIdIdx: index("positions_normalized_file_id_idx").on(table.fileId),
    instrumentKeyIdx: index("positions_normalized_instrument_key_idx").on(table.instrumentKey),
    symbolMarketIdx: index("positions_normalized_symbol_market_idx").on(
      table.symbol,
      table.market
    ),
  })
);

export const insertPositionNormalizedSchema = createInsertSchema(positionsNormalized, {
  fileId: z.number().positive("File ID is required"),
  instrumentKey: z.string().min(1, "Instrument key is required"),
  symbol: z.string().optional(),
  market: z.string().optional(),
  isin: z.string().optional(),
  qty: z.string().regex(/^-?\d+(\.\d{1,8})?$/, "Invalid quantity format"),
  price: z.string().regex(/^-?\d+(\.\d{1,8})?$/, "Invalid price format").optional(),
  currency: z.string().min(1, "Currency is required"),
  asOfDate: z.date().optional(),
  sourceRowRef: z.string().optional(),
});
export const selectPositionNormalizedSchema = createSelectSchema(positionsNormalized);
export type PositionNormalized = z.infer<typeof selectPositionNormalizedSchema>;
export type NewPositionNormalized = z.infer<typeof insertPositionNormalizedSchema>;
