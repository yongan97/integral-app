import type { PdfExtractionResult } from '@/lib/pdf/extract';
import type { Parser, InstitutionDetectionResult, ParserResult } from './types';
import { GaliciaParser } from './galicia';
import { SantanderParser } from './santander';
import { BBVAParser } from './bbva';
import { MAEParser } from './mae';
import { BYMAParser } from './byma';
import { VetacapParser } from './vetacap';
import { GenericParser } from './generic';

export class ParserRouter {
  private parsers: Parser[] = [
    new GaliciaParser(),
    new SantanderParser(),
    new BBVAParser(),
    new MAEParser(),
    new BYMAParser(),
    new VetacapParser(),
    new GenericParser(), // Fallback parser
  ];

  /**
   * Detect which institution and parser should handle this document
   */
  detectInstitution(content: PdfExtractionResult): InstitutionDetectionResult {
    const text = content.text.toLowerCase();
    const metadata = content.metadata;
    
    // Institution detection patterns
    const patterns = [
      {
        institution: 'Banco Galicia',
        parserKey: 'galicia',
        keywords: ['banco galicia', 'galicia', 'bgalicia'],
        metadataKeys: ['galicia', 'bgalicia'],
      },
      {
        institution: 'Banco Santander',
        parserKey: 'santander',
        keywords: ['santander', 'banco santander'],
        metadataKeys: ['santander'],
      },
      {
        institution: 'BBVA',
        parserKey: 'bbva',
        keywords: ['bbva', 'banco bbva'],
        metadataKeys: ['bbva'],
      },
      {
        institution: 'Mercado Abierto Electrónico',
        parserKey: 'mae',
        keywords: ['mae', 'mercado abierto electronico', 'mercado abierto electrónico'],
        metadataKeys: ['mae'],
      },
      {
        institution: 'BYMA',
        parserKey: 'byma',
        keywords: ['byma', 'bolsas y mercados argentinos'],
        metadataKeys: ['byma'],
      },
      {
        institution: 'Vetacap',
        parserKey: 'vetacap',
        keywords: ['vetacap', 'gallo', 'home broker', 'homebroker'],
        metadataKeys: ['vetacap', 'gallo'],
      },
    ];

    let bestMatch: InstitutionDetectionResult = {
      institution: 'Unknown',
      parserKey: 'generic',
      confidence: 0,
      matchedKeywords: [],
    };

    for (const pattern of patterns) {
      const matchedKeywords: string[] = [];
      let score = 0;

      // Check text content
      for (const keyword of pattern.keywords) {
        if (text.includes(keyword)) {
          matchedKeywords.push(keyword);
          score += 1;
        }
      }

      // Check metadata (creator, producer, etc.)
      const metadataText = [
        metadata.creator,
        metadata.producer,
        metadata.title,
        metadata.author,
        metadata.subject,
      ].join(' ').toLowerCase();

      for (const metadataKey of pattern.metadataKeys) {
        if (metadataText.includes(metadataKey)) {
          matchedKeywords.push(`metadata:${metadataKey}`);
          score += 2; // Metadata matches have higher weight
        }
      }

      const confidence = Math.min(score / pattern.keywords.length, 1.0);
      
      if (confidence > bestMatch.confidence) {
        bestMatch = {
          institution: pattern.institution,
          parserKey: pattern.parserKey,
          confidence,
          matchedKeywords,
        };
      }
    }

    return bestMatch;
  }

  /**
   * Find the appropriate parser for the given content
   */
  findParser(content: PdfExtractionResult): Parser {
    // First, try specific parsers
    for (const parser of this.parsers) {
      if (parser.parserKey !== 'generic' && parser.canParse(content)) {
        return parser;
      }
    }

    // Fallback to generic parser
    return this.parsers.find(p => p.parserKey === 'generic') || new GenericParser();
  }

  /**
   * Parse document using the most appropriate parser
   */
  async parseDocument(content: PdfExtractionResult, fileName: string): Promise<ParserResult> {
    const detection = this.detectInstitution(content);
    const parser = this.findParser(content);

    console.log(`Detected institution: ${detection.institution} (${detection.confidence * 100}% confidence)`);
    console.log(`Using parser: ${parser.name}`);
    console.log(`Matched keywords: ${detection.matchedKeywords.join(', ')}`);

    try {
      const result = await parser.parse(content, fileName);
      
      // Add detection info to result
      result.institution = detection.institution;
      result.parserKey = detection.parserKey;

      return result;
    } catch (error) {
      console.error(`Parser ${parser.name} failed:`, error);
      
      // Fallback to generic parser if specific parser fails
      if (parser.parserKey !== 'generic') {
        console.log('Falling back to generic parser...');
        const genericParser = new GenericParser();
        const result = await genericParser.parse(content, fileName);
        result.institution = detection.institution;
        result.parserKey = 'generic';
        result.warnings.push(`Failed to parse with ${parser.name}, used generic parser`);
        return result;
      }
      
      throw error;
    }
  }

  /**
   * Get all available parsers
   */
  getAvailableParsers(): Parser[] {
    return [...this.parsers];
  }

  /**
   * Register a new parser
   */
  registerParser(parser: Parser): void {
    // Remove existing parser with same key
    this.parsers = this.parsers.filter(p => p.parserKey !== parser.parserKey);
    // Add new parser (before generic)
    const genericIndex = this.parsers.findIndex(p => p.parserKey === 'generic');
    if (genericIndex >= 0) {
      this.parsers.splice(genericIndex, 0, parser);
    } else {
      this.parsers.push(parser);
    }
  }
}

// Singleton instance
export const parserRouter = new ParserRouter();