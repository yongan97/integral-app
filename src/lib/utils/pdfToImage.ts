import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from 'canvas';
import { pathToFileURL } from 'url';

// Configurar worker path para pdfjs
if (typeof window === 'undefined') {
  // Solo en Node.js - usar versión legacy compatible con Node
  const workerPath = require.resolve('pdfjs-dist/legacy/build/pdf.worker.min.mjs');
  // Convertir a file:// URL para compatibilidad con Windows
  pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;
}

/**
 * Convierte un PDF buffer a imágenes (una por página)
 *
 * @param buffer - Buffer del archivo PDF
 * @param options - Opciones de renderizado
 * @returns Array de buffers de imágenes PNG
 */
export async function pdfToImages(
  buffer: ArrayBuffer,
  options: {
    scale?: number;
    maxPages?: number;
  } = {}
): Promise<Buffer[]> {
  const { scale = 2.0, maxPages } = options;

  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useWorkerFetch: false,
      isEvalSupported: false,
      useSystemFonts: true,
    });

    const pdfDocument = await loadingTask.promise;
    const numPages = pdfDocument.numPages;
    const pagesToRender = maxPages ? Math.min(numPages, maxPages) : numPages;

    console.log();

    const images: Buffer[] = [];

    for (let pageNum = 1; pageNum <= pagesToRender; pageNum++) {
      const page = await pdfDocument.getPage(pageNum);
      const viewport = page.getViewport({ scale });

      const canvas = createCanvas(viewport.width, viewport.height);
      const context = canvas.getContext('2d');

      await page.render({
        canvasContext: context as any,
        viewport: viewport,
        canvas: canvas as any,
      }).promise;

      const pngBuffer = canvas.toBuffer('image/png');
      images.push(pngBuffer);

      console.log();
    }

    return images;
  } catch (error) {
    console.error('[PDF to Image] Error converting PDF:', error);
    throw new Error();
  }
}

export async function pdfToImage(
  buffer: ArrayBuffer,
  scale: number = 2.0
): Promise<Buffer> {
  const images = await pdfToImages(buffer, { scale, maxPages: 1 });
  if (images.length === 0) {
    throw new Error('PDF has no pages');
  }
  return images[0];
}

export function imageToBase64(imageBuffer: Buffer): string {
  return imageBuffer.toString('base64');
}
