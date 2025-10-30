/**
 * Convierte un PDF a imágenes PNG usando pdfjs-dist + node-canvas
 * Compatible con Windows
 */
import * as pdfjsLib from "pdfjs-dist";
import { createCanvas } from "canvas";

// Configurar worker path
if (typeof window === "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = require.resolve(
    "pdfjs-dist/build/pdf.worker.mjs"
  );
}

interface PdfToImagesOptions {
  scale?: number;
  maxPages?: number;
}

/**
 * Convierte un PDF a imágenes PNG
 * @param buffer - ArrayBuffer del PDF
 * @param options - Opciones de conversión
 * @returns Array de buffers PNG
 */
export async function pdfToImages(
  buffer: ArrayBuffer,
  options: PdfToImagesOptions = {}
): Promise<Buffer[]> {
  const { scale = 2.0, maxPages = 3 } = options;

  try {
    console.log("[PDF to Image] Loading PDF...");

    // Cargar el PDF
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;
    const numPages = Math.min(pdf.numPages, maxPages);

    console.log(`[PDF to Image] Converting ${numPages} page(s)...`);

    const images: Buffer[] = [];

    // Procesar cada página
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale });

      // Crear canvas
      const canvas = createCanvas(viewport.width, viewport.height);
      const context = canvas.getContext("2d");

      // Renderizar página
      await page.render({
        canvasContext: context as any,
        viewport: viewport,
      }).promise;

      // Convertir canvas a PNG buffer
      const pngBuffer = canvas.toBuffer("image/png");
      images.push(pngBuffer);

      console.log(`[PDF to Image] Converted page ${pageNum}/${numPages}`);
    }

    console.log(`[PDF to Image] Done! Generated ${images.length} image(s)`);

    return images;
  } catch (error) {
    console.error("[PDF to Image] Error:", error);
    throw new Error(
      `Failed to convert PDF to images: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Convierte Buffer a base64
 */
export function imageToBase64(imageBuffer: Buffer): string {
  return imageBuffer.toString("base64");
}

/**
 * Convierte solo la primera página
 */
export async function pdfToImage(
  buffer: ArrayBuffer,
  scale: number = 2.0
): Promise<Buffer> {
  const images = await pdfToImages(buffer, { scale, maxPages: 1 });
  if (images.length === 0) {
    throw new Error("PDF has no pages");
  }
  return images[0];
}
