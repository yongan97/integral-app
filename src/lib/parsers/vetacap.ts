import type { Parser, ParserResult } from './types';
import type { PdfExtractionResult } from '@/lib/pdf/extract';
import type { Holding, Transaction, TransactionType } from '@/types/schemas';

export class VetacapParser implements Parser {
  name = 'Vetacap/Gallo Home Broker Parser';
  parserKey = 'vetacap';

  canParse(content: PdfExtractionResult): boolean {
    const text = content.text.toLowerCase();
    const metadata = content.metadata;

    // Check for Vetacap/Gallo-specific indicators
    const indicators = [
      'vetacap',
      'gallo',
      'home broker',
      'homebroker',
    ];

    const hasIndicatorInText = indicators.some(indicator => text.includes(indicator));

    const metadataText = [
      metadata.creator,
      metadata.producer,
      metadata.title,
      metadata.author,
    ].join(' ').toLowerCase();

    const hasIndicatorInMetadata = indicators.some(indicator => metadataText.includes(indicator));

    return hasIndicatorInText || hasIndicatorInMetadata;
  }

  async parse(content: PdfExtractionResult, fileName: string): Promise<ParserResult> {
    const warnings: string[] = [];
    const text = content.text;

    // Debug logging
    console.log('=== VETACAP PARSER DEBUG ===');
    console.log('First 500 characters of PDF text:');
    console.log(text.substring(0, 500));
    console.log('===========================');

    // Detect document type
    const documentType = this.detectDocumentType(text);

    // Extract date
    const asOfDate = this.extractDate(text);
    if (!asOfDate) {
      warnings.push('Could not detect document date');
      // Use today's date as fallback
      console.warn('Using current date as fallback');
    }

    const result: ParserResult = {
      institution: 'Vetacap',
      parserKey: this.parserKey,
      documentType,
      asOfDate: asOfDate || new Date(),
      warnings,
      rawData: {
        fileName,
        extractedText: text,
        metadata: content.metadata,
      },
    };

    if (documentType === 'PORTFOLIO') {
      try {
        result.holdings = this.parseHoldings(text, asOfDate || new Date());
        console.log(`Parsed ${result.holdings.length} holdings`);
        if (result.holdings.length === 0) {
          warnings.push('No holdings found in document');
          warnings.push('Please check browser console for extracted text sample');
        } else {
          warnings.push(`Successfully extracted ${result.holdings.length} holdings`);
        }
      } catch (error) {
        console.error('Holdings parsing error:', error);
        warnings.push(`Failed to parse holdings: ${error instanceof Error ? error.message : 'Unknown error'}`);
        result.holdings = [];
      }
    } else {
      try {
        result.transactions = this.parseTransactions(text);
        if (result.transactions.length === 0) {
          warnings.push('No transactions found in document');
        }
      } catch (error) {
        warnings.push(`Failed to parse transactions: ${error instanceof Error ? error.message : 'Unknown error'}`);
        result.transactions = [];
      }
    }

    return result;
  }

  private detectDocumentType(text: string): 'PORTFOLIO' | 'STATEMENT' {
    const lowerText = text.toLowerCase();

    const portfolioKeywords = [
      'tenencia',
      'cartera',
      'posicion',
      'posición',
      'holdings',
      'portfolio',
    ];

    const statementKeywords = [
      'movimientos',
      'transacciones',
      'operaciones',
      'extracto',
    ];

    const hasPortfolioKeywords = portfolioKeywords.some(kw => lowerText.includes(kw));
    const hasStatementKeywords = statementKeywords.some(kw => lowerText.includes(kw));

    return hasStatementKeywords && !hasPortfolioKeywords ? 'STATEMENT' : 'PORTFOLIO';
  }

  private extractDate(text: string): Date | undefined {
    // Try various date formats common in Argentine documents
    const datePatterns = [
      // DD/MM/YYYY with context
      /(?:fecha|date|al|hasta|posici[oó]n\s+al)[\s:]*(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/i,
      // Just DD/MM/YYYY anywhere
      /\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})\b/,
      // YYYY-MM-DD
      /\b(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\b/,
      // DD de MONTH de YYYY
      /(\d{1,2})\s+de\s+(\w+)\s+de\s+(\d{4})/i,
      // MONTH DD, YYYY
      /(\w+)\s+(\d{1,2}),\s+(\d{4})/i,
    ];

    const months: Record<string, number> = {
      'enero': 0, 'febrero': 1, 'marzo': 2, 'abril': 3,
      'mayo': 4, 'junio': 5, 'julio': 6, 'agosto': 7,
      'septiembre': 8, 'octubre': 9, 'noviembre': 10, 'diciembre': 11,
      'january': 0, 'february': 1, 'march': 2, 'april': 3,
      'may': 4, 'june': 5, 'july': 6, 'august': 7,
      'september': 8, 'october': 9, 'november': 10, 'december': 11,
      'jan': 0, 'feb': 1, 'mar': 2, 'apr': 3, 'jun': 5, 'jul': 6,
      'aug': 7, 'sep': 8, 'oct': 9, 'nov': 10, 'dec': 11,
    };

    for (const pattern of datePatterns) {
      const match = text.match(pattern);
      if (match) {
        try {
          let date: Date;

          if (pattern.source.includes('de\\s+') && match.length === 4) {
            // Spanish format: DD de MONTH de YYYY
            const day = parseInt(match[1]);
            const monthName = match[2].toLowerCase();
            const year = parseInt(match[3]);
            const month = months[monthName];

            if (month !== undefined) {
              date = new Date(year, month, day);
            } else {
              console.warn(`Unknown month: ${monthName}`);
              continue;
            }
          } else if (pattern.source.includes('\\w+') && match.length === 4) {
            // MONTH DD, YYYY format
            const monthName = match[1].toLowerCase();
            const day = parseInt(match[2]);
            const year = parseInt(match[3]);
            const month = months[monthName];

            if (month !== undefined) {
              date = new Date(year, month, day);
            } else {
              console.warn(`Unknown month: ${monthName}`);
              continue;
            }
          } else if (match[1].length === 4) {
            // YYYY-MM-DD
            date = new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
          } else {
            // DD/MM/YYYY
            date = new Date(parseInt(match[3]), parseInt(match[2]) - 1, parseInt(match[1]));
          }

          // Validate date is reasonable
          const now = new Date();
          const tenYearsAgo = new Date(now.getFullYear() - 10, 0, 1);
          const oneYearFromNow = new Date(now.getFullYear() + 1, 11, 31);

          if (date >= tenYearsAgo && date <= oneYearFromNow) {
            console.log(`Extracted date: ${date.toISOString().split('T')[0]}`);
            return date;
          } else {
            console.warn(`Date out of range: ${date.toISOString()}`);
          }
        } catch (error) {
          console.warn(`Date parsing error:`, error);
          continue;
        }
      }
    }

    console.warn('No valid date found in document');
    return undefined;
  }

  private parseHoldings(text: string, asOfDate: Date): Omit<Holding, 'id' | 'institutionId'>[] {
    const holdings: Omit<Holding, 'id' | 'institutionId'>[] = [];

    // Find the holdings table section
    // The header is: "Detalle Especie Estado Cantidad Precio Importe %S/T Costo %Var Resultado Pesos"
    const tableHeaderPattern = /Detalle\s+Especie\s+Estado\s+Cantidad\s+Precio\s+Importe/i;
    const headerMatch = text.search(tableHeaderPattern);

    if (headerMatch === -1) {
      console.warn('Could not find holdings table header');
      return holdings;
    }

    // Get the text after the header
    const tableContent = text.substring(headerMatch);
    console.log('Table content length:', tableContent.length);
    console.log('First 1000 chars of table:', tableContent.substring(0, 1000));

    // Skip non-ticker keywords that appear in the table
    const skipKeywords = ['total', 'subtotal', 'cuenta', 'corriente', 'tenencia', 'portafolio'];

    // Currency codes to filter out (these are cash positions, not holdings)
    const currencyKeywords = ['usd', 'ars', 'eur', 'mep'];

    // Gallo format: TICKER NAME [Estado] Cantidad Precio Importe %S/T Costo %Var Resultado
    // Examples:
    // PAMP PAMPA ENERGIA S.A. A Liq 13.500,00 4.515,00 60.952.500,00 0,00 0,00 0,00 0,00
    // ABEV CEDEAR AMBEV S.A. 1.481,00 9.600,00 14.217.600,00 10,11 10.358,74 -7,32 -1.123.697,77
    // AL30 BONO REP. ARGENTINA USD STEP UP 2030 Total 89.430,00 0,00 15.862.848,30 -99,44 0,00

    // Pattern: TICKER followed by text (name), then numbers
    // We need to capture: TICKER, and then find the next 3 number groups (Cantidad, Precio, Importe)
    // Extended to capture 2-6 letter tickers followed by optional numbers (like AL30, GD30, etc.)
    const holdingPattern = /\b([A-Z]{2,6}\d{0,4})\s+([A-Za-z0-9\sÁ-ú.,&\-()]+?)\s+((?:A\s+)?Liq|Total|Disponible|Garantia|Garantía)?\s*(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)\s+(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)\s+(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)/g;

    let match;
    let matchCount = 0;

    while ((match = holdingPattern.exec(tableContent)) !== null) {
      try {
        const ticker = match[1].trim();
        const name = match[2].trim();
        // estado = match[3] (optional, not used currently)
        const quantity = this.parseNumber(match[4]);
        const price = this.parseNumber(match[5]);
        const importe = this.parseNumber(match[6]);

        console.log(`Found potential holding: ${ticker} (${name}) - Qty: ${quantity}, Price: ${price}, Importe: ${importe}`);

        // Skip if ticker is a keyword to ignore
        if (skipKeywords.some(kw => ticker.toLowerCase() === kw)) {
          console.log(`Skipping keyword: ${ticker}`);
          continue;
        }

        // Skip if ticker is a currency code
        if (currencyKeywords.some(kw => ticker.toLowerCase() === kw)) {
          console.log(`Skipping currency: ${ticker}`);
          continue;
        }

        // Skip BONO ticker if it's actually AL30 or other bond ticker
        // The actual ticker should be in the name like "AL30 BONO REP..."
        if (ticker === 'BONO' || ticker === 'CEDEAR') {
          console.log(`Skipping generic instrument type: ${ticker}`);
          continue;
        }

        // Validate the data
        if (!ticker || ticker.length < 2 || ticker.length > 6) {
          console.warn(`Invalid ticker length: ${ticker}`);
          continue;
        }

        // Allow zero price for some bonds/instruments
        if (quantity <= 0 || importe < 0) {
          console.warn(`Invalid values for ${ticker}: qty=${quantity}, importe=${importe}`);
          continue;
        }

        // Check if we already added this ticker (avoid duplicates)
        if (holdings.some(h => h.ticker === ticker)) {
          console.log(`Duplicate ticker: ${ticker}, skipping`);
          continue;
        }

        const category = this.determineCategory(ticker);
        const currency = this.determineCurrency(ticker, name);

        holdings.push({
          asOfDate,
          ticker,
          name: name || ticker,
          category,
          quantity,
          price,
          currency,
          marketValue: importe,
        });

        matchCount++;
        console.log(`✓ Matched holding #${matchCount}: ${ticker} (${name}) - Qty: ${quantity} - Price: ${price} - Value: ${importe}`);
      } catch (error) {
        console.warn(`Error parsing holding:`, error, match);
        continue;
      }
    }

    console.log(`Total holdings matched: ${matchCount}`);

    return holdings;
  }

  private parseTransactions(text: string): Omit<Transaction, 'id' | 'hash' | 'institutionId' | 'documentId'>[] {
    const transactions: Omit<Transaction, 'id' | 'hash' | 'institutionId' | 'documentId'>[] = [];

    console.log('Parsing transactions from text...');

    // Common transaction patterns for Gallo/Vetacap statements
    // Pattern 1: BUY/SELL: DATE TICKER OPERATION QUANTITY PRICE AMOUNT
    const buySellPattern = /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})\s+([A-Z]{2,6}\d{0,4})\s+.*?(COMPRA|VENTA|BUY|SELL|Compra|Venta)\s+(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)\s+(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)\s+(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)/gi;

    // Pattern 2: DIV/COUPON: DATE TICKER DIVIDEND/COUPON AMOUNT
    const divCouponPattern = /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})\s+([A-Z]{2,6}\d{0,4})\s+.*?(DIVIDENDO|RENTA|DIVIDEND|COUPON|DIV)\s+(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)/gi;

    // Pattern 3: DEPOSIT/WITHDRAWAL: DATE DEPOSIT/WITHDRAWAL AMOUNT CURRENCY
    const cashPattern = /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})\s+.*?(DEPOSITO|RETIRO|DEPOSIT|WITHDRAWAL|EXTRACCION)\s+(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)\s+(USD|ARS|EUR)?/gi;

    // Pattern 4: FEE: DATE FEE/COMMISSION AMOUNT
    const feePattern = /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})\s+.*?(COMISION|COMISIÓN|FEE|GASTO|ARANCEL)\s+(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)/gi;

    let match;

    // Parse BUY/SELL transactions
    while ((match = buySellPattern.exec(text)) !== null) {
      try {
        const tradeDate = this.parseDate(match[1]);
        if (!tradeDate) continue;

        const ticker = match[2].trim();
        const operation = match[3].toUpperCase();
        const quantity = this.parseNumber(match[4]);
        const price = this.parseNumber(match[5]);
        const amount = this.parseNumber(match[6]);

        const type: TransactionType = operation.includes('COMPRA') || operation === 'BUY' ? 'BUY' : 'SELL';
        const currency = this.determineCurrency(ticker, match[0]);

        transactions.push({
          tradeDate,
          type,
          ticker,
          quantity,
          price,
          currency,
          amount: type === 'BUY' ? -Math.abs(amount) : Math.abs(amount), // BUY is negative (outflow)
        });

        console.log(`✓ Matched ${type} transaction: ${ticker} - Qty: ${quantity} - Price: ${price}`);
      } catch (error) {
        console.warn('Error parsing BUY/SELL transaction:', error);
        continue;
      }
    }

    // Parse DIV/COUPON transactions
    while ((match = divCouponPattern.exec(text)) !== null) {
      try {
        const tradeDate = this.parseDate(match[1]);
        if (!tradeDate) continue;

        const ticker = match[2].trim();
        const incomeType = match[3].toUpperCase();
        const amount = this.parseNumber(match[4]);

        const type: TransactionType = incomeType.includes('DIVIDEND') || incomeType.includes('DIV') ? 'DIV' : 'COUPON';
        const currency = this.determineCurrency(ticker, match[0]);

        transactions.push({
          tradeDate,
          type,
          ticker,
          currency,
          amount: Math.abs(amount), // Income is positive (inflow)
        });

        console.log(`✓ Matched ${type} transaction: ${ticker} - Amount: ${amount}`);
      } catch (error) {
        console.warn('Error parsing DIV/COUPON transaction:', error);
        continue;
      }
    }

    // Parse DEPOSIT/WITHDRAWAL transactions
    while ((match = cashPattern.exec(text)) !== null) {
      try {
        const tradeDate = this.parseDate(match[1]);
        if (!tradeDate) continue;

        const operation = match[2].toUpperCase();
        const amount = this.parseNumber(match[3]);
        const currency = match[4] || 'ARS';

        const type: TransactionType = operation.includes('DEPOSITO') || operation.includes('DEPOSIT') ? 'DEPOSIT' : 'WITHDRAWAL';

        transactions.push({
          tradeDate,
          type,
          currency,
          amount: type === 'DEPOSIT' ? Math.abs(amount) : -Math.abs(amount), // DEPOSIT is positive, WITHDRAWAL is negative
        });

        console.log(`✓ Matched ${type} transaction: ${currency} ${amount}`);
      } catch (error) {
        console.warn('Error parsing DEPOSIT/WITHDRAWAL transaction:', error);
        continue;
      }
    }

    // Parse FEE transactions
    while ((match = feePattern.exec(text)) !== null) {
      try {
        const tradeDate = this.parseDate(match[1]);
        if (!tradeDate) continue;

        const amount = this.parseNumber(match[3]);

        transactions.push({
          tradeDate,
          type: 'FEE',
          currency: 'ARS', // Assume ARS for fees unless specified
          amount: -Math.abs(amount), // Fees are negative (outflow)
          description: match[2],
        });

        console.log(`✓ Matched FEE transaction: ${amount}`);
      } catch (error) {
        console.warn('Error parsing FEE transaction:', error);
        continue;
      }
    }

    console.log(`Total transactions matched: ${transactions.length}`);

    return transactions;
  }

  private parseDate(dateString: string): Date | undefined {
    try {
      const parts = dateString.split(/[\/\-\.]/);
      if (parts.length !== 3) return undefined;

      // Try DD/MM/YYYY format (most common in Argentine documents)
      const day = parseInt(parts[0]);
      const month = parseInt(parts[1]) - 1; // Month is 0-indexed
      const year = parseInt(parts[2]);

      if (isNaN(day) || isNaN(month) || isNaN(year)) return undefined;

      const date = new Date(year, month, day);

      // Validate date is reasonable
      const now = new Date();
      const tenYearsAgo = new Date(now.getFullYear() - 10, 0, 1);
      const oneYearFromNow = new Date(now.getFullYear() + 1, 11, 31);

      if (date >= tenYearsAgo && date <= oneYearFromNow) {
        return date;
      }

      return undefined;
    } catch {
      return undefined;
    }
  }

  private parseNumber(value: string): number {
    // Handle both comma and dot as decimal separators
    // Argentine format: 1.234,56 or 1234,56
    // Remove thousands separators and replace comma with dot
    const cleaned = value
      .replace(/\./g, '') // Remove dots (thousands separator)
      .replace(/,/g, '.'); // Replace comma with dot (decimal separator)

    return parseFloat(cleaned);
  }

  private determineCategory(ticker: string): Holding['category'] {
    const tickerUpper = ticker.toUpperCase();

    // CEDEARs typically end with D or have specific patterns
    if (tickerUpper.endsWith('D') && tickerUpper.length === 4) {
      return 'CEDEAR';
    }

    // Argentine bonds typically start with certain prefixes
    if (tickerUpper.match(/^(AL|AY|GD|TO|TC|TJ)/)) {
      return 'BONO';
    }

    // Cash positions
    if (tickerUpper.match(/^(ARS|USD|EUR|PESO|DOLAR)/)) {
      return 'CASH';
    }

    // ONs (Obligaciones Negociables)
    if (tickerUpper.match(/^[A-Z]+O$/)) {
      return 'ON';
    }

    // Default to ACCION (stock)
    return 'ACCION';
  }

  private determineCurrency(ticker: string, context: string): string {
    const contextLower = context.toLowerCase();

    // Look for currency indicators in the context
    if (contextLower.includes('usd') || contextLower.includes('dolar') || contextLower.includes('dollar')) {
      return 'USD';
    }

    // CEDEARs are typically in USD
    if (ticker.toUpperCase().endsWith('D') && ticker.length === 4) {
      return 'USD';
    }

    // Default to ARS
    return 'ARS';
  }
}
