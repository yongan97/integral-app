import type { Parser, ParserResult } from './types';
import type { PdfExtractionResult } from '@/lib/pdf/extract';
import { GenericParser } from './generic';

export class BYMAParser implements Parser {
  name = 'BYMA Parser';
  parserKey = 'byma';
  private genericParser = new GenericParser();

  canParse(content: PdfExtractionResult): boolean {
    const text = content.text.toLowerCase();
    const metadata = content.metadata;
    
    const bymaIndicators = ['byma', 'bolsas y mercados argentinos'];
    const hasText = bymaIndicators.some(indicator => text.includes(indicator));
    
    const metadataText = [metadata.creator, metadata.producer, metadata.title, metadata.author].join(' ').toLowerCase();
    const hasMetadata = bymaIndicators.some(indicator => metadataText.includes(indicator));

    return hasText || hasMetadata;
  }

  async parse(content: PdfExtractionResult, fileName: string): Promise<ParserResult> {
    const result = await this.genericParser.parse(content, fileName);
    result.institution = 'BYMA';
    result.parserKey = this.parserKey;
    result.warnings = ['BYMA-specific parser not yet implemented', 'Using generic parser as fallback', ...result.warnings];
    return result;
  }
}