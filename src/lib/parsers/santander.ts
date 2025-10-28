import type { Parser, ParserResult } from './types';
import type { PdfExtractionResult } from '@/lib/pdf/extract';
import { GenericParser } from './generic';

export class SantanderParser implements Parser {
  name = 'Banco Santander Parser';
  parserKey = 'santander';
  private genericParser = new GenericParser();

  canParse(content: PdfExtractionResult): boolean {
    const text = content.text.toLowerCase();
    const metadata = content.metadata;
    
    const santanderIndicators = ['santander', 'banco santander'];
    const hasText = santanderIndicators.some(indicator => text.includes(indicator));
    
    const metadataText = [metadata.creator, metadata.producer, metadata.title, metadata.author].join(' ').toLowerCase();
    const hasMetadata = santanderIndicators.some(indicator => metadataText.includes(indicator));

    return hasText || hasMetadata;
  }

  async parse(content: PdfExtractionResult, fileName: string): Promise<ParserResult> {
    const result = await this.genericParser.parse(content, fileName);
    result.institution = 'Banco Santander';
    result.parserKey = this.parserKey;
    result.warnings = ['Santander-specific parser not yet implemented', 'Using generic parser as fallback', ...result.warnings];
    return result;
  }
}