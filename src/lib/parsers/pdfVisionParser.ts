import Anthropic from "@anthropic-ai/sdk";
import type { ParseResult, ParsedRow } from "./types";
import { logParseError } from "./utils";

/**
 * Esquema esperado para la respuesta de AI Vision
 */
interface PortfolioData {
  client?: {
    name?: string;
    accountNumber?: string;
  };
  date?: string; // ISO format
  fxRate?: number | null;
  totals?: {
    usd?: number | null;
    ars?: number | null;
  };
  positions: Array<{
    category?: string; // "Acciones" | "CEDEARs" | "Fondos" | "Cuenta Corriente" | etc.
    ticker: string;
    description?: string;
    quantity: number;
    price?: number;
    amountUSD?: number;
    currency?: string;
    variationPct?: number | null;
    resultUSD?: number | null;
  }>;
}

/**
 * Prompt para extraer datos estructurados de PDFs de portafolios
 */
const PORTFOLIO_EXTRACTION_PROMPT = `
Lee CUIDADOSAMENTE el PDF adjunto que contiene un estado de portafolio de inversiones y extrae TODAS las posiciones que encuentres.

IMPORTANTE: Debes leer el DOCUMENTO ADJUNTO (la imagen del PDF), NO uses los ejemplos de abajo.

**Reglas para extracción:**
1. Extrae TODAS las posiciones individuales que aparecen en la tabla del PDF
2. NO incluyas filas de subtotales ("Subtotal Acciones", "Subtotal CEDEARs", etc.)
3. Para cada posición extrae: ticker, descripción completa, cantidad, precio, importe, moneda, categoría

4. **CRÍTICO - Clasificación de Categorías**:
   Usa tu conocimiento del mercado financiero argentino para clasificar CADA instrumento correctamente.
   NO te bases en secciones del PDF. Analiza el TICKER y usa las siguientes reglas:

   **"CEDEARs"**: Acciones de empresas extranjeras que cotizan en Argentina como CEDEARs:
   - Empresas tech USA: AAPL, GOOGL, MSFT, META, NVDA, AMZN, NFLX, TSLA
   - Otras USA: KO, PEP, WMT, JPM, BAC, DIS, NKE, MCD, INTC, AMD, etc.
   - ETFs internacionales: QQQ, SPY, EWZ, IWM, IBIT, ARKK, etc.
   - Si el ticker es de 3-5 letras y es una empresa/ETF extranjero → CEDEARs

   **"Acciones"**: Empresas argentinas que cotizan en BYMA:
   - Bancos: GGAL, BBAR, BMA, SUPV, COME
   - Energía: YPF, YPFD, TGSU2, TGNO4, PAMP, EDN, CECO2
   - Telecomunicaciones: TECO2, TRAN
   - Retail: LOMA, CRES
   - Industrial: ALUA, MIRG, TXAR, VIST, DGCU2
   - Holding: BHIP
   - Si es una empresa argentina → Acciones

   **"Fondos"**: Fondos comunes de inversión (FCI):
   - Nombres largos que contienen "FCI", "FONDO", "AHORRO", etc.
   - Ejemplos: ALLAAHORRA, SUPERFONDO, etc.

   **"Bonos"**: Títulos públicos y obligaciones negociables:
   - Formato típico: AL30, AE38, GD30, GD35, etc.
   - ONs: Nombres de empresa + O + número

   **"Cuenta Corriente"**: Solo efectivo en cuenta:
   - Explícitamente: "Pesos", "USD MEP", "Dólares", "Efectivo"
   - NO confundir con tickers de empresas

   **"Otro"**: Solo si realmente no puedes clasificar

5. Extrae también metadata: nombre cliente, número cuenta, fecha, tipo de cambio, totales
6. Los números deben ser números, NO strings
7. Si no tienes un dato, ponlo como null

**Formato de salida (JSON):**
{
  "client": { "name": "...", "accountNumber": "..." },
  "date": "YYYY-MM-DD",
  "fxRate": número,
  "totals": { "usd": número, "ars": número },
  "positions": [
    {
      "category": "Acciones|CEDEARs|Fondos|Bonos|Cuenta Corriente|Otro",
      "ticker": "símbolo corto",
      "description": "nombre completo",
      "quantity": número,
      "price": número,
      "amountUSD": número,
      "currency": "USD|ARS",
      "variationPct": número o null,
      "resultUSD": número o null
    }
  ]
}

Responde SOLO con el JSON, sin comentarios ni explicaciones.
`;

/**
 * Parsea un PDF de portafolio usando AI Vision (Claude)
 *
 * @param buffer - Buffer del archivo PDF
 * @returns Resultado del parseo con filas y metadata
 */
export async function parsePDFWithVision(
  buffer: ArrayBuffer
): Promise<ParseResult> {
  // Verificar que existe la API key
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Please configure it in .env.local to use AI Vision PDF parsing."
    );
  }

  try {
    console.log("[PDF Vision] Preparing PDF for Claude...");

    // Convertir ArrayBuffer a base64
    const pdfBuffer = Buffer.from(buffer);
    const pdfBase64 = pdfBuffer.toString("base64");

    console.log(`[PDF Vision] PDF size: ${(pdfBuffer.length / 1024).toFixed(2)} KB`);

    // Inicializar cliente de Anthropic
    const anthropic = new Anthropic({
      apiKey: apiKey,
    });

    console.log("[PDF Vision] Sending PDF to Claude Vision...");

    // Hacer request a Claude Vision con el PDF directamente
    const message = await anthropic.messages.create({
      model: "claude-opus-4-20250514",
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "document" as const,
              source: {
                type: "base64" as const,
                media_type: "application/pdf" as const,
                data: pdfBase64,
              },
            },
            {
              type: "text",
              text: PORTFOLIO_EXTRACTION_PROMPT,
            },
          ],
        },
      ],
    });

    // Extraer el texto de la respuesta
    const responseText = message.content
      .filter((block) => block.type === "text")
      .map((block) => (block as any).text)
      .join("\n");

    console.log("[PDF Vision] Received response from Claude");

    // Parsear JSON de la respuesta
    let portfolioData: PortfolioData;
    try {
      // Limpiar la respuesta (por si tiene markdown code blocks)
      const jsonText = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();

      portfolioData = JSON.parse(jsonText);
    } catch (error) {
      console.error("[PDF Vision] Failed to parse JSON response:", responseText);
      throw new Error(
        `Failed to parse Claude response as JSON: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }

    // Validar que tenemos posiciones
    if (!portfolioData.positions || portfolioData.positions.length === 0) {
      throw new Error("No positions found in Claude response");
    }

    console.log(
      `[PDF Vision] Extracted ${portfolioData.positions.length} positions`
    );

    // Log de categorías para debugging
    console.log("[PDF Vision] Categories assigned:");
    portfolioData.positions.forEach((pos, idx) => {
      console.log(`  ${idx + 1}. ${pos.ticker} → ${pos.category}`);
    });

    // Convertir a ParseResult (formato esperado por Integral)
    const rows: ParsedRow[] = portfolioData.positions.map((pos) => ({
      especie: pos.ticker,
      ticker: pos.ticker,
      symbol: pos.ticker,
      descripcion: pos.description || pos.ticker,
      categoria: pos.category || "Otro",
      cantidad: pos.quantity,
      qty: pos.quantity,
      quantity: pos.quantity,
      precio: pos.price || null,
      price: pos.price || null,
      importe: pos.amountUSD || null,
      amount: pos.amountUSD || null,
      amountUSD: pos.amountUSD || null,
      moneda: pos.currency || "USD",
      currency: pos.currency || "USD",
      variacion: pos.variationPct || null,
      variationPct: pos.variationPct || null,
      resultado: pos.resultUSD || null,
      resultUSD: pos.resultUSD || null,
    }));

    // Metadata adicional
    const meta: any = {
      columns: [
        "especie",
        "ticker",
        "descripcion",
        "categoria",
        "cantidad",
        "precio",
        "importe",
        "moneda",
        "variacion",
        "resultado",
      ],
      source: "ai-vision",
      model: "claude-opus-4-20250514",
    };

    // Agregar metadata del portafolio si existe
    if (portfolioData.client) {
      meta.client = portfolioData.client;
    }
    if (portfolioData.date) {
      meta.date = portfolioData.date;
    }
    if (portfolioData.fxRate) {
      meta.fxRate = portfolioData.fxRate;
    }
    if (portfolioData.totals) {
      meta.totals = portfolioData.totals;
    }

    return {
      rows,
      meta,
    };
  } catch (error) {
    logParseError("PDF Vision parsing", error);
    throw new Error(
      `Failed to parse PDF with AI Vision: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Verifica si AI Vision está disponible (si existe API key configurada)
 */
export function isVisionAvailable(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}
