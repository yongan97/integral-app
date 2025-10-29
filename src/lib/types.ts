import type {
  File,
  PositionRaw,
  PositionNormalized,
  InstrumentMap,
} from "@/db/schema";

// ============================================================================
// File Types
// ============================================================================

export type FileType = "csv" | "xlsx" | "pdf" | "unknown";

export interface ParsedFile {
  id: string;
  name: string;
  type: FileType;
  size: number;
  hash: string;
  uploadedAt: Date;
  status: "pending" | "processing" | "completed" | "error";
  error?: string;
}

export interface FileUpload {
  file: File;
  hash: string;
  accountId?: string;
}

// ============================================================================
// Parser Types
// ============================================================================

export interface RawTransaction {
  date: string | Date;
  description: string;
  amount: number | string;
  type?: "debit" | "credit";
  ticker?: string;
  quantity?: number | string;
  price?: number | string;
  category?: string;
  metadata?: Record<string, unknown>;
}

export interface ParserResult {
  success: boolean;
  data: RawTransaction[];
  errors: string[];
  metadata: {
    rowCount: number;
    institution?: string;
    accountNumber?: string;
    parsedAt: Date;
  };
}

export interface ParserOptions {
  institution?: string;
  dateFormat?: string;
  encoding?: string;
  skipRows?: number;
}

// ============================================================================
// Domain Types
// ============================================================================

export interface NormalizedTransaction {
  date: Date;
  description: string;
  amount: string; // Decimal as string
  type: "debit" | "credit";
  ticker?: string;
  quantity?: string;
  price?: string;
  category?: string;
  metadata?: string; // JSON string
}

export interface Position {
  ticker: string;
  quantity: number;
  averagePrice: number;
  currentPrice?: number;
  totalCost: number;
  currentValue: number;
  gainLoss: number;
  gainLossPercent: number;
  accountId: string;
  accountName: string;
}

export interface Consolidation {
  positions: Position[];
  totalValue: number;
  totalCost: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  byAccount: Record<string, {
    positions: Position[];
    totalValue: number;
    totalCost: number;
  }>;
  byTicker: Record<string, {
    totalQuantity: number;
    averagePrice: number;
    accounts: string[];
  }>;
  currency: string;
  lastUpdated: Date;
}

// ============================================================================
// Summary Types
// ============================================================================

export interface DashboardSummary {
  totalAccounts: number;
  totalTransactions: number;
  totalPositions: number;
  portfolioValue: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  lastUpdate: Date;
}

// ============================================================================
// Chart Types
// ============================================================================

export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
}

export interface PositionChartData {
  name: string;
  value: number;
  percentage: number;
  color?: string;
  [key: string]: string | number | undefined; // Index signature for recharts compatibility
}

// ============================================================================
// API Response Types
// ============================================================================

export interface ApiResponse<T> {
  success: boolean;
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

// ============================================================================
// Export Types
// ============================================================================

export type ExportFormat = "xlsx" | "pdf";

export interface ExportOptions {
  format: ExportFormat;
  filename: string;
  includeMetadata?: boolean;
  dateRange?: {
    from: Date;
    to: Date;
  };
}

export interface ExportResult {
  success: boolean;
  buffer?: Buffer;
  filename?: string;
  error?: string;
}

// ============================================================================
// Utility Types
// ============================================================================

export type SafeTryResult<T> =
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: Error };

export interface LogEntry {
  level: "info" | "warn" | "error" | "debug";
  message: string;
  timestamp: Date;
  context?: Record<string, unknown>;
}

// ============================================================================
// Re-exports from schema
// ============================================================================

export type { File, PositionRaw, PositionNormalized, InstrumentMap };
