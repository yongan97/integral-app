import { pdfExtractor, PdfExtractionResult } from '@/lib/pdf/extract';
import { parserRouter } from '@/lib/parsers/router';
import { db } from '@/lib/db';
import type { ParserResult, InstrumentRule } from '@/lib/parsers/types';
import type { Document, Holding, Transaction, Institution, Cashflow } from '@/types/schemas';
import { generateTransactionHash, generateCashflowsFromTransactions } from './cashflow-generator';

export interface IngestionProgress {
  currentFile: string;
  processedFiles: number;
  totalFiles: number;
  currentStep: 'extracting' | 'parsing' | 'saving';
  progress: number; // 0-100
}

export interface IngestionResult {
  totalFiles: number;
  successfulFiles: number;
  failedFiles: number;
  totalHoldings: number;
  totalTransactions: number;
  totalCashflows: number;
  institutions: string[];
  warnings: string[];
  errors: { file: string; error: string }[];
  documents: Document[];
}

export interface IngestionOptions {
  onProgress?: (progress: IngestionProgress) => void;
  validateData?: boolean;
  skipDuplicates?: boolean;
  signal?: AbortSignal;
}

export class IngestionPipeline {
  /**
   * Process multiple PDF files through the complete ingestion pipeline
   */
  async processFiles(files: File[], options: IngestionOptions = {}): Promise<IngestionResult> {
    const { onProgress, validateData = true, skipDuplicates = true, signal } = options;
    
    const result: IngestionResult = {
      totalFiles: files.length,
      successfulFiles: 0,
      failedFiles: 0,
      totalHoldings: 0,
      totalTransactions: 0,
      totalCashflows: 0,
      institutions: [],
      warnings: [],
      errors: [],
      documents: [],
    };

    for (let i = 0; i < files.length; i++) {
      // Check for cancellation
      if (signal?.aborted) {
        const error = new Error('Processing cancelled by user');
        error.name = 'AbortError';
        throw error;
      }

      const file = files[i];

      try {
        onProgress?.({
          currentFile: file.name,
          processedFiles: i,
          totalFiles: files.length,
          currentStep: 'extracting',
          progress: (i / files.length) * 100,
        });

        const fileResult = await this.processSingleFile(file, {
          onProgress: (step) => {
            onProgress?.({
              currentFile: file.name,
              processedFiles: i,
              totalFiles: files.length,
              currentStep: step,
              progress: ((i + 0.5) / files.length) * 100,
            });
          },
          validateData,
          skipDuplicates,
        });

        // Merge results
        result.successfulFiles++;
        result.totalHoldings += fileResult.holdings?.length || 0;
        result.totalTransactions += fileResult.transactions?.length || 0;
        result.totalCashflows += fileResult.cashflows?.length || 0;
        result.warnings.push(...fileResult.warnings);
        result.documents.push(fileResult.document);

        // Track unique institutions
        if (!result.institutions.includes(fileResult.institution)) {
          result.institutions.push(fileResult.institution);
        }

      } catch (error) {
        result.failedFiles++;
        result.errors.push({
          file: file.name,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        console.error(`Failed to process ${file.name}:`, error);
      }
    }

    onProgress?.({
      currentFile: '',
      processedFiles: files.length,
      totalFiles: files.length,
      currentStep: 'saving',
      progress: 100,
    });

    return result;
  }

  /**
   * Process a single PDF file
   */
  async processSingleFile(
    file: File,
    options: {
      onProgress?: (step: 'extracting' | 'parsing' | 'saving') => void;
      validateData?: boolean;
      skipDuplicates?: boolean;
    } = {}
  ): Promise<{
    document: Document;
    institution: string;
    holdings?: Holding[];
    transactions?: Transaction[];
    cashflows?: Cashflow[];
    warnings: string[];
  }> {
    const { onProgress, validateData = true, skipDuplicates = true } = options;

    // Step 1: Extract PDF content
    onProgress?.('extracting');
    const extractedContent = await pdfExtractor.extractFromFile(file);

    // Step 2: Parse content
    onProgress?.('parsing');
    const parseResult = await parserRouter.parseDocument(extractedContent, file.name);

    // Step 3: Normalize and validate data
    const { document, holdings, transactions, cashflows } = await this.normalizeAndPersist(
      file,
      extractedContent,
      parseResult,
      { validateData, skipDuplicates }
    );

    onProgress?.('saving');

    return {
      document,
      institution: parseResult.institution,
      holdings,
      transactions,
      cashflows,
      warnings: parseResult.warnings,
    };
  }

  /**
   * Normalize parsed data and persist to database
   */
  private async normalizeAndPersist(
    file: File,
    extractedContent: PdfExtractionResult,
    parseResult: ParserResult,
    options: { validateData: boolean; skipDuplicates: boolean }
  ): Promise<{
    document: Document;
    holdings?: Holding[];
    transactions?: Transaction[];
    cashflows?: Cashflow[];
  }> {
    // Ensure institution exists
    const institution = await this.ensureInstitution(parseResult.institution, parseResult.parserKey);

    // Create document record
    const document: Omit<Document, 'id'> = {
      fileName: file.name,
      bytes: await file.arrayBuffer(),
      text: extractedContent.text,
      institutionId: institution.id,
      kind: parseResult.documentType,
      importedAt: new Date(),
    };

    // Save document
    const savedDocumentId = await db.documents.add(document as Document);
    const savedDocument = await db.documents.get(savedDocumentId) as Document;

    let savedHoldings: Holding[] | undefined;
    let savedTransactions: Transaction[] | undefined;
    let savedCashflows: Cashflow[] | undefined;

    // Process holdings if present
    if (parseResult.holdings && parseResult.holdings.length > 0) {
      const normalizedHoldings = await this.normalizeHoldings(
        parseResult.holdings,
        institution.id,
        options
      );

      if (normalizedHoldings.length > 0) {
        await db.holdings.bulkAdd(normalizedHoldings);
        savedHoldings = normalizedHoldings;
      }
    }

    // Process transactions if present
    if (parseResult.transactions && parseResult.transactions.length > 0) {
      const normalizedTransactions = await this.normalizeTransactions(
        parseResult.transactions,
        institution.id,
        savedDocument.id,
        options
      );

      if (normalizedTransactions.length > 0) {
        await db.transactions.bulkAdd(normalizedTransactions);
        savedTransactions = normalizedTransactions;

        // Generate cashflows from transactions
        const cashflows = generateCashflowsFromTransactions(
          normalizedTransactions,
          institution.id,
          savedDocument.id
        );

        if (cashflows.length > 0) {
          await db.cashflows.bulkAdd(cashflows);
          savedCashflows = cashflows;
        }
      }
    }

    return {
      document: savedDocument,
      holdings: savedHoldings,
      transactions: savedTransactions,
      cashflows: savedCashflows,
    };
  }

  /**
   * Ensure institution exists in database
   */
  private async ensureInstitution(name: string, parserKey: string): Promise<Institution> {
    // Try to find existing institution
    const existing = await db.institutions.where('parserKey').equals(parserKey).first();
    
    if (existing) {
      return existing;
    }

    // Create new institution
    const institution: Institution = {
      id: crypto.randomUUID(),
      name,
      parserKey,
    };

    await db.institutions.add(institution);
    return institution;
  }

  /**
   * Normalize holdings data
   */
  private async normalizeHoldings(
    holdings: Omit<Holding, 'id' | 'institutionId'>[],
    institutionId: string,
    options: { validateData: boolean; skipDuplicates: boolean }
  ): Promise<Holding[]> {
    const normalized: Holding[] = [];

    for (const holding of holdings) {
      // Apply instrument rules
      const normalizedHolding = await this.applyInstrumentRules({
        ...holding,
        id: crypto.randomUUID(),
        institutionId,
      });

      // Skip duplicates if requested
      if (options.skipDuplicates) {
        const existing = await db.holdings
          .where('[ticker+asOfDate]')
          .equals([normalizedHolding.ticker, normalizedHolding.asOfDate])
          .first();
        
        if (existing) {
          console.log(`Skipping duplicate holding: ${normalizedHolding.ticker} on ${normalizedHolding.asOfDate}`);
          continue;
        }
      }

      normalized.push(normalizedHolding);
    }

    return normalized;
  }

  /**
   * Normalize transactions data
   */
  private async normalizeTransactions(
    transactions: Omit<Transaction, 'id' | 'hash' | 'institutionId' | 'documentId'>[],
    institutionId: string,
    documentId: string,
    options: { validateData: boolean; skipDuplicates: boolean }
  ): Promise<Transaction[]> {
    const normalized: Transaction[] = [];

    for (const transaction of transactions) {
      // Generate hash for deduplication
      const transactionWithInstitution = {
        ...transaction,
        institutionId,
      } as Omit<Transaction, 'id' | 'hash'>;

      const hash = generateTransactionHash(transactionWithInstitution);

      // Skip duplicates if requested
      if (options.skipDuplicates) {
        const existing = await db.transactions
          .where('[hash+institutionId]')
          .equals([hash, institutionId])
          .first();

        if (existing) {
          console.log(`Skipping duplicate transaction: ${transaction.type} ${transaction.ticker || ''} on ${transaction.tradeDate.toISOString().split('T')[0]} (hash: ${hash.substring(0, 8)}...)`);
          continue;
        }
      }

      const normalizedTransaction: Transaction = {
        ...transaction,
        id: crypto.randomUUID(),
        hash,
        institutionId,
        documentId,
      };

      normalized.push(normalizedTransaction);
    }

    return normalized;
  }

  /**
   * Apply instrument learning rules to normalize holdings
   */
  private async applyInstrumentRules(holding: Holding): Promise<Holding> {
    // Get instrument rules from settings
    const rules = await this.getInstrumentRules();
    
    for (const rule of rules) {
      let matches = false;
      
      try {
        // Try as regex first
        const regex = new RegExp(rule.pattern, 'i');
        matches = regex.test(holding.name) || regex.test(holding.ticker);
      } catch {
        // Fallback to exact match
        const pattern = rule.pattern.toLowerCase();
        matches = holding.name.toLowerCase().includes(pattern) || 
                  holding.ticker.toLowerCase().includes(pattern);
      }
      
      if (matches) {
        holding.category = rule.category;
        if (rule.name) {
          holding.name = rule.name;
        }
        break; // Apply first matching rule only
      }
    }

    return holding;
  }

  /**
   * Get instrument rules from settings
   */
  private async getInstrumentRules(): Promise<InstrumentRule[]> {
    try {
      const rulesSettings = await db.settings.where('key').equals('instrumentRules').first();
      if (rulesSettings) {
        return JSON.parse(rulesSettings.value);
      }
    } catch (error) {
      console.warn('Failed to load instrument rules:', error);
    }
    
    return [];
  }
}

// Singleton instance
export const ingestionPipeline = new IngestionPipeline();