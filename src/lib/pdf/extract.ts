// Lazy load PDF.js to reduce initial bundle size
let pdfjsLib: typeof import('pdfjs-dist') | null = null;

async function getPdfJs() {
  if (!pdfjsLib) {
    pdfjsLib = await import('pdfjs-dist');

    // Configure pdfjs worker - use local file served from public directory
    if (typeof window !== 'undefined') {
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    }
  }
  return pdfjsLib;
}

export interface PdfMetadata {
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
  producer?: string;
  creationDate?: Date;
  modificationDate?: Date;
  pages: number;
}

export interface PdfExtractionResult {
  text: string;
  metadata: PdfMetadata;
  pageTexts: string[];
}

export class PdfExtractor {
  /**
   * Extract text and metadata from a PDF file
   */
  async extractFromFile(file: File): Promise<PdfExtractionResult> {
    const arrayBuffer = await file.arrayBuffer();
    return this.extractFromBuffer(arrayBuffer);
  }

  /**
   * Extract text and metadata from a PDF buffer
   */
  async extractFromBuffer(buffer: ArrayBuffer): Promise<PdfExtractionResult> {
    try {
      const pdfjs = await getPdfJs();
      const pdf = await pdfjs.getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
        disableFontFace: false,
      }).promise;

      // Extract metadata
      const metadata = await this.extractMetadata(pdf);

      // Extract text from all pages
      const pageTexts: string[] = [];
      
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        const pageText = textContent.items
          .map((item: any) => {
            // Handle both text items and marked content
            if ('str' in item) {
              return item.str;
            }
            return '';
          })
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
          
        pageTexts.push(pageText);
      }

      // Combine all page texts
      const fullText = pageTexts.join('\n\n').trim();

      return {
        text: fullText,
        metadata: {
          ...metadata,
          pages: pdf.numPages,
        },
        pageTexts,
      };
    } catch (error) {
      console.error('Error extracting PDF:', error);
      throw new Error(`Failed to extract PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract metadata from PDF document
   */
  private async extractMetadata(pdf: any): Promise<Omit<PdfMetadata, 'pages'>> {
    try {
      const metadata = await pdf.getMetadata();
      const info = metadata.info || {};

      return {
        title: info.Title || undefined,
        author: info.Author || undefined,
        subject: info.Subject || undefined,
        creator: info.Creator || undefined,
        producer: info.Producer || undefined,
        creationDate: this.parseDate(info.CreationDate),
        modificationDate: this.parseDate(info.ModDate),
      };
    } catch (error) {
      console.warn('Could not extract PDF metadata:', error);
      return {};
    }
  }

  /**
   * Parse PDF date string to Date object
   */
  private parseDate(dateString?: string): Date | undefined {
    if (!dateString) return undefined;
    
    try {
      // PDF dates are in format: D:YYYYMMDDHHmmSSOHH'mm
      if (dateString.startsWith('D:')) {
        const cleanDate = dateString.substring(2, 16); // Take YYYYMMDDHHMMSS part
        const year = parseInt(cleanDate.substring(0, 4));
        const month = parseInt(cleanDate.substring(4, 6)) - 1; // Month is 0-indexed
        const day = parseInt(cleanDate.substring(6, 8));
        const hour = parseInt(cleanDate.substring(8, 10)) || 0;
        const minute = parseInt(cleanDate.substring(10, 12)) || 0;
        const second = parseInt(cleanDate.substring(12, 14)) || 0;
        
        return new Date(year, month, day, hour, minute, second);
      }
      
      // Fallback: try to parse as regular date
      return new Date(dateString);
    } catch (error) {
      console.warn('Could not parse PDF date:', dateString, error);
      return undefined;
    }
  }

  /**
   * Check if a file is a valid PDF
   */
  static isValidPdf(file: File): boolean {
    return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  }

  /**
   * Get file size in a human readable format
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// Singleton instance
export const pdfExtractor = new PdfExtractor();