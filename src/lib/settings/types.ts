import type { InstrumentCategory } from '@/types/schemas';

export interface AppSettings {
  baseCurrency: string;
  numberFormat: 'es-AR' | 'en-US';
  dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
}

export interface InstrumentRule {
  id: string;
  pattern: string; // Regex or exact match
  category: InstrumentCategory;
  name?: string; // Optional: normalize instrument name
  source: 'user' | 'system';
  createdAt: string;
}

export interface DataSnapshot {
  version: string;
  exportedAt: string;
  baseCurrency: string;
  settings: AppSettings;
  institutions: any[];
  holdings: any[];
  transactions: any[];
  cashflows: any[];
  instrumentRules: InstrumentRule[];
  stats: {
    totalHoldings: number;
    totalTransactions: number;
    totalCashflows: number;
    totalInstitutions: number;
  };
}
