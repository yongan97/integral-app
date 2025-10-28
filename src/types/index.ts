export type InstrumentCategory = 
  | 'BONO' 
  | 'ACCION' 
  | 'CEDEAR' 
  | 'FONDO' 
  | 'ON' 
  | 'CASH' 
  | 'OTRO';

export interface Holding {
  id: string;
  asOfDate: Date;
  instrumentId?: string;
  ticker: string;
  name: string;
  category: InstrumentCategory;
  quantity: number;
  price: number;
  currency: string;
  marketValue: number;
  institutionId: string;
}

export interface Transaction {
  id: string;
  tradeDate: Date;
  settleDate?: Date;
  type: string;
  ticker: string;
  quantity: number;
  price: number;
  fees?: number;
  currency: string;
  amount: number;
  institutionId: string;
}

export interface Cashflow {
  id: string;
  date: Date;
  amount: number;
  currency: string;
  label: string;
}

export interface Document {
  id: string;
  fileName: string;
  bytes?: ArrayBuffer;
  text?: string;
  institutionId: string;
  kind: 'PORTFOLIO' | 'STATEMENT';
  importedAt: Date;
}

export interface Institution {
  id: string;
  name: string;
  parserKey: string;
}

export interface Snapshot {
  id: string;
  date: Date;
  totalsByCategory: Record<InstrumentCategory, number>;
  mvTotal: number;
  baseCurrency: string;
}

export interface Settings {
  id: string;
  key: string;
  value: string;
}