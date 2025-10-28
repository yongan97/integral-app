import type { Holding, Transaction, InstrumentCategory } from '@/types/schemas';
import type { PdfExtractionResult } from '@/lib/pdf/extract';

export interface ParserResult {
  institution: string;
  parserKey: string;
  documentType: 'PORTFOLIO' | 'STATEMENT';
  asOfDate?: Date;
  holdings?: Omit<Holding, 'id' | 'institutionId'>[];
  transactions?: Omit<Transaction, 'id' | 'hash' | 'institutionId' | 'documentId'>[];
  warnings: string[];
  rawData?: Record<string, any>;
}

export interface Parser {
  name: string;
  parserKey: string;
  
  /**
   * Check if this parser can handle the given PDF content
   */
  canParse(content: PdfExtractionResult): boolean;
  
  /**
   * Parse the PDF content and return structured data
   */
  parse(content: PdfExtractionResult, fileName: string): Promise<ParserResult>;
}

export interface InstitutionDetectionResult {
  institution: string;
  parserKey: string;
  confidence: number;
  matchedKeywords: string[];
}

export interface InstrumentRule {
  pattern: string; // regex pattern or exact match
  category: InstrumentCategory;
  name?: string;
  source: 'user' | 'system';
  createdAt: Date;
}