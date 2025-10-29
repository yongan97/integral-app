// Common types used across the application

export type TransactionType = "debit" | "credit";

export type TransactionCategory =
  | "income"
  | "expense"
  | "investment"
  | "transfer"
  | "dividend"
  | "interest"
  | "fee";

export type Currency = "ARS" | "USD" | "EUR" | "BRL";

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface ExportOptions {
  format: "xlsx" | "pdf";
  filename: string;
  includeMetadata?: boolean;
}

export interface DateRange {
  from: Date;
  to: Date;
}

export interface PortfolioSummary {
  totalValue: number;
  totalCost: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  currency: Currency;
  lastUpdated: Date;
}
