import type { Parser, ParserResult } from './types';
import type { PdfExtractionResult } from '@/lib/pdf/extract';
import { GenericParser } from './generic';

export class GaliciaParser implements Parser {
  name = 'Banco Galicia Parser';
  parserKey = 'galicia';
  private genericParser = new GenericParser();

  canParse(content: PdfExtractionResult): boolean {
    const text = content.text.toLowerCase();
    const metadata = content.metadata;
    
    // Check for Galicia-specific indicators
    const galiciaIndicators = [
      'banco galicia',
      'galicia',
      'bgalicia',
    ];

    const hasGaliciaText = galiciaIndicators.some(indicator => text.includes(indicator));
    
    const metadataText = [
      metadata.creator,
      metadata.producer,
      metadata.title,
      metadata.author,
    ].join(' ').toLowerCase();
    
    const hasGaliciaMetadata = galiciaIndicators.some(indicator => metadataText.includes(indicator));

    return hasGaliciaText || hasGaliciaMetadata;
  }

  async parse(content: PdfExtractionResult, fileName: string): Promise<ParserResult> {
    // TODO: Implement Galicia-specific parsing logic
    // For now, use generic parser with Galicia-specific institution
    const result = await this.genericParser.parse(content, fileName);
    
    result.institution = 'Banco Galicia';
    result.parserKey = this.parserKey;
    result.warnings = [
      'Galicia-specific parser not yet implemented',
      'Using generic parser as fallback',
      ...result.warnings,
    ];

    return result;
  }

  // TODO: Add Galicia-specific parsing methods
  // private parseGaliciaPortfolio(text: string): Holding[] { ... }
  // private parseGaliciaStatement(text: string): Transaction[] { ... }
}