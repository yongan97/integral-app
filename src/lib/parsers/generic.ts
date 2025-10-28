import type { Parser, ParserResult } from './types';
import type { PdfExtractionResult } from '@/lib/pdf/extract';

export class GenericParser implements Parser {
  name = 'Generic Parser';
  parserKey = 'generic';

  canParse(content: PdfExtractionResult): boolean {
    // Generic parser can always attempt to parse
    return true;
  }

  async parse(content: PdfExtractionResult, fileName: string): Promise<ParserResult> {
    const warnings: string[] = [];
    
    // Try to detect document type based on content
    const text = content.text.toLowerCase();
    let documentType: 'PORTFOLIO' | 'STATEMENT' = 'PORTFOLIO';
    
    // Look for statement indicators
    const statementKeywords = [
      'movimientos',
      'transacciones',
      'operaciones',
      'extracto',
      'estado de cuenta',
      'resumen',
      'statement',
      'transactions',
    ];
    
    const portfolioKeywords = [
      'portfolio',
      'cartera',
      'tenencias',
      'posiciones',
      'holdings',
      'saldos',
      'posición',
    ];

    const hasStatementKeywords = statementKeywords.some(keyword => text.includes(keyword));
    const hasPortfolioKeywords = portfolioKeywords.some(keyword => text.includes(keyword));
    
    if (hasStatementKeywords && !hasPortfolioKeywords) {
      documentType = 'STATEMENT';
    }

    warnings.push('Using generic parser - specific institution parser not available');
    warnings.push(`Detected document type: ${documentType} based on content analysis`);

    // Try to extract basic information
    const asOfDate = this.extractDate(content.text);
    if (asOfDate) {
      warnings.push(`Extracted date: ${asOfDate.toISOString().split('T')[0]}`);
    } else {
      warnings.push('Could not detect document date');
    }

    // For generic parser, we'll return empty results but with proper structure
    const result: ParserResult = {
      institution: 'Unknown',
      parserKey: this.parserKey,
      documentType,
      asOfDate,
      warnings,
      rawData: {
        fileName,
        extractedText: content.text,
        metadata: content.metadata,
        pageCount: content.pageTexts.length,
      },
    };

    if (documentType === 'PORTFOLIO') {
      result.holdings = [];
      warnings.push('Holdings extraction not implemented for generic parser');
    } else {
      result.transactions = [];
      warnings.push('Transaction extraction not implemented for generic parser');
    }

    return result;
  }

  private extractDate(text: string): Date | undefined {
    // Try to find dates in various formats
    const datePatterns = [
      /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/g, // DD/MM/YYYY or DD-MM-YYYY
      /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/g, // YYYY/MM/DD or YYYY-MM-DD
      /(\d{1,2})\s+de\s+(\w+)\s+de\s+(\d{4})/gi, // DD de MONTH de YYYY (Spanish)
    ];

    for (const pattern of datePatterns) {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        try {
          let date: Date;
          
          if (pattern.source.includes('de')) {
            // Spanish format: DD de MONTH de YYYY
            const day = parseInt(match[1]);
            const monthName = match[2].toLowerCase();
            const year = parseInt(match[3]);
            
            const months: Record<string, number> = {
              'enero': 0, 'febrero': 1, 'marzo': 2, 'abril': 3,
              'mayo': 4, 'junio': 5, 'julio': 6, 'agosto': 7,
              'septiembre': 8, 'octubre': 9, 'noviembre': 10, 'diciembre': 11
            };
            
            const month = months[monthName];
            if (month !== undefined) {
              date = new Date(year, month, day);
            } else {
              continue;
            }
          } else if (match[1].length === 4) {
            // YYYY/MM/DD format
            date = new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
          } else {
            // DD/MM/YYYY format
            date = new Date(parseInt(match[3]), parseInt(match[2]) - 1, parseInt(match[1]));
          }
          
          // Validate date is reasonable (not too old or in future)
          const now = new Date();
          const fiveYearsAgo = new Date(now.getFullYear() - 5, now.getMonth(), now.getDate());
          const oneYearFromNow = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
          
          if (date >= fiveYearsAgo && date <= oneYearFromNow) {
            return date;
          }
        } catch (error) {
          // Invalid date, continue with next match
          continue;
        }
      }
    }
    
    return undefined;
  }
}