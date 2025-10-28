import type { Parser, ParserResult } from './types';
import type { PdfExtractionResult } from '@/lib/pdf/extract';
import { GenericParser } from './generic';

export class MAEParser implements Parser {
  name = 'MAE Parser';
  parserKey = 'mae';
  private genericParser = new GenericParser();

  canParse(content: PdfExtractionResult): boolean {
    const text = content.text.toLowerCase();
    const metadata = content.metadata;
    
    const maeIndicators = ['mae', 'mercado abierto electronico', 'mercado abierto electrónico'];
    const hasText = maeIndicators.some(indicator => text.includes(indicator));
    
    const metadataText = [metadata.creator, metadata.producer, metadata.title, metadata.author].join(' ').toLowerCase();
    const hasMetadata = maeIndicators.some(indicator => metadataText.includes(indicator));

    return hasText || hasMetadata;
  }

  async parse(content: PdfExtractionResult, fileName: string): Promise<ParserResult> {
    const result = await this.genericParser.parse(content, fileName);
    result.institution = 'Mercado Abierto Electrónico';
    result.parserKey = this.parserKey;
    result.warnings = ['MAE-specific parser not yet implemented', 'Using generic parser as fallback', ...result.warnings];
    return result;
  }
}