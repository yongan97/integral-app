import { pgTable, text, timestamp, uuid, decimal, integer, index } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users);
export const selectUserSchema = createSelectSchema(users);
export type User = z.infer<typeof selectUserSchema>;
export type NewUser = z.infer<typeof insertUserSchema>;

// Accounts table (cuentas)
export const accounts = pgTable("accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  institution: text("institution").notNull(),
  accountNumber: text("account_number"),
  currency: text("currency").notNull().default("ARS"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("accounts_user_id_idx").on(table.userId),
}));

export const insertAccountSchema = createInsertSchema(accounts);
export const selectAccountSchema = createSelectSchema(accounts);
export type Account = z.infer<typeof selectAccountSchema>;
export type NewAccount = z.infer<typeof insertAccountSchema>;

// Transactions table (movimientos)
export const transactions = pgTable("transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  date: timestamp("date").notNull(),
  description: text("description").notNull(),
  amount: decimal("amount", { precision: 20, scale: 2 }).notNull(),
  type: text("type").notNull(), // 'debit' | 'credit'
  category: text("category"),
  ticker: text("ticker"), // Para inversiones
  quantity: decimal("quantity", { precision: 20, scale: 8 }),
  price: decimal("price", { precision: 20, scale: 2 }),
  metadata: text("metadata"), // JSON string para datos adicionales
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  accountIdIdx: index("transactions_account_id_idx").on(table.accountId),
  dateIdx: index("transactions_date_idx").on(table.date),
  tickerIdx: index("transactions_ticker_idx").on(table.ticker),
}));

export const insertTransactionSchema = createInsertSchema(transactions, {
  amount: z.string().regex(/^-?\d+(\.\d{1,2})?$/, "Invalid amount format"),
  quantity: z.string().regex(/^-?\d+(\.\d{1,8})?$/, "Invalid quantity format").optional(),
  price: z.string().regex(/^-?\d+(\.\d{1,2})?$/, "Invalid price format").optional(),
});
export const selectTransactionSchema = createSelectSchema(transactions);
export type Transaction = z.infer<typeof selectTransactionSchema>;
export type NewTransaction = z.infer<typeof insertTransactionSchema>;

// Holdings table (tenencias actuales)
export const holdings = pgTable("holdings", {
  id: uuid("id").defaultRandom().primaryKey(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  ticker: text("ticker").notNull(),
  quantity: decimal("quantity", { precision: 20, scale: 8 }).notNull(),
  averagePrice: decimal("average_price", { precision: 20, scale: 2 }).notNull(),
  currentPrice: decimal("current_price", { precision: 20, scale: 2 }),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
}, (table) => ({
  accountIdIdx: index("holdings_account_id_idx").on(table.accountId),
  tickerIdx: index("holdings_ticker_idx").on(table.ticker),
}));

export const insertHoldingSchema = createInsertSchema(holdings, {
  quantity: z.string().regex(/^-?\d+(\.\d{1,8})?$/, "Invalid quantity format"),
  averagePrice: z.string().regex(/^-?\d+(\.\d{1,2})?$/, "Invalid price format"),
  currentPrice: z.string().regex(/^-?\d+(\.\d{1,2})?$/, "Invalid price format").optional(),
});
export const selectHoldingSchema = createSelectSchema(holdings);
export type Holding = z.infer<typeof selectHoldingSchema>;
export type NewHolding = z.infer<typeof insertHoldingSchema>;
