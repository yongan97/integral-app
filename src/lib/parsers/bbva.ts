import type { Parser, ParserResult } from './types';
import type { PdfExtractionResult } from '@/lib/pdf/extract';
import { GenericParser } from './generic';

export class BBVAParser implements Parser {
  name = 'BBVA Parser';
  parserKey = 'bbva';
  private genericParser = new GenericParser();

  canParse(content: PdfExtractionResult): boolean {
    const text = content.text.toLowerCase();
    const metadata = content.metadata;
    
    const bbvaIndicators = ['bbva', 'banco bbva'];
    const hasText = bbvaIndicators.some(indicator => text.includes(indicator));
    
    const metadataText = [metadata.creator, metadata.producer, metadata.title, metadata.author].join(' ').toLowerCase();
    const hasMetadata = bbvaIndicators.some(indicator => metadataText.includes(indicator));

    return hasText || hasMetadata;
  }

  async parse(content: PdfExtractionResult, fileName: string): Promise<ParserResult> {
    const result = await this.genericParser.parse(content, fileName);
    result.institution = 'BBVA';
    result.parserKey = this.parserKey;
    result.warnings = ['BBVA-specific parser not yet implemented', 'Using generic parser as fallback', ...result.warnings];
    return result;
  }
}