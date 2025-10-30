import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import { generateExcelReport } from "./excel-exporter";
import type { ConsolidatedPosition, ConsolidationSummary } from "@/lib/domain";

describe("Excel Exporter", () => {
  const samplePositions: ConsolidatedPosition[] = [
    {
      instrumentKey: "GGAL.BCBA",
      symbol: "GGAL",
      market: "BCBA",
      isin: "ARGGAL000006",
      currency: "ARS",
      qtySum: 150,
      avgPrice: 1100,
      totalValue: 165000,
      components: [
        { fileId: 1, fileName: "file1.csv", qty: 100, price: 1000 },
        { fileId: 2, fileName: "file2.csv", qty: 50, price: 1200 },
      ],
      fileCount: 2,
    },
    {
      instrumentKey: "YPF.NYSE",
      symbol: "YPF",
      market: "NYSE",
      isin: null,
      currency: "USD",
      qtySum: 50,
      avgPrice: 25,
      totalValue: 1250,
      components: [{ fileId: 1, fileName: "file1.csv", qty: 50, price: 25 }],
      fileCount: 1,
    },
  ];

  const sampleSummary: ConsolidationSummary = {
    activeFilesCount: 2,
    totalInstrumentsCount: 2,
    totalEstimatedValue: 166250,
    positionsByInstrument: 3,
    byCurrency: [
      { currency: "ARS", instrumentsCount: 1, totalValue: 165000 },
      { currency: "USD", instrumentsCount: 1, totalValue: 1250 },
    ],
  };

  describe("generateExcelReport", () => {
    it("should generate a valid Excel buffer", async () => {
      const buffer = await generateExcelReport(samplePositions, sampleSummary);

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });

    it("should create a workbook with 3 sheets", async () => {
      const buffer = await generateExcelReport(samplePositions, sampleSummary);

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);

      expect(workbook.worksheets.length).toBe(3);
      expect(workbook.getWorksheet("Resumen")).toBeDefined();
      expect(workbook.getWorksheet("Consolidado")).toBeDefined();
      expect(workbook.getWorksheet("Detalle por Archivo")).toBeDefined();
    });

    it("should have correct data in Consolidado sheet", async () => {
      const buffer = await generateExcelReport(samplePositions, sampleSummary);

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);

      const worksheet = workbook.getWorksheet("Consolidado");
      expect(worksheet).toBeDefined();

      // Header row
      const headerRow = worksheet!.getRow(1);
      expect(headerRow.getCell(1).value).toBe("Instrumento");
      expect(headerRow.getCell(2).value).toBe("Symbol");
      expect(headerRow.getCell(3).value).toBe("Market");

      // Data rows (should be 2 positions)
      const row2 = worksheet!.getRow(2);
      expect(row2.getCell(1).value).toBe("GGAL.BCBA");
      expect(row2.getCell(2).value).toBe("GGAL");
      expect(row2.getCell(3).value).toBe("BCBA");
      expect(row2.getCell(5).value).toBe(150); // Cantidad

      const row3 = worksheet!.getRow(3);
      expect(row3.getCell(1).value).toBe("YPF.NYSE");
      expect(row3.getCell(2).value).toBe("YPF");
    });

    it("should have correct data in Detalle por Archivo sheet", async () => {
      const buffer = await generateExcelReport(samplePositions, sampleSummary);

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);

      const worksheet = workbook.getWorksheet("Detalle por Archivo");
      expect(worksheet).toBeDefined();

      // Header row
      const headerRow = worksheet!.getRow(1);
      expect(headerRow.getCell(1).value).toBe("Instrumento");
      expect(headerRow.getCell(5).value).toBe("Archivo");

      // Should have 3 rows of data (2 components for GGAL + 1 for YPF)
      const row2 = worksheet!.getRow(2);
      expect(row2.getCell(1).value).toBe("GGAL.BCBA");
      expect(row2.getCell(5).value).toBe("file1.csv");

      const row3 = worksheet!.getRow(3);
      expect(row3.getCell(1).value).toBe("GGAL.BCBA");
      expect(row3.getCell(5).value).toBe("file2.csv");

      const row4 = worksheet!.getRow(4);
      expect(row4.getCell(1).value).toBe("YPF.NYSE");
      expect(row4.getCell(5).value).toBe("file1.csv");
    });

    it("should have summary statistics in Resumen sheet", async () => {
      const buffer = await generateExcelReport(samplePositions, sampleSummary);

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);

      const worksheet = workbook.getWorksheet("Resumen");
      expect(worksheet).toBeDefined();

      // Title
      const titleRow = worksheet!.getRow(1);
      expect(titleRow.getCell(1).value).toBe("Resumen de Consolidación");

      // Look for "Archivos Activos" stat
      let foundArchivosActivos = false;
      worksheet!.eachRow((row, rowNumber) => {
        if (rowNumber > 4) {
          // Skip header rows
          const cell1 = row.getCell(1).value;
          const cell2 = row.getCell(2).value;
          if (cell1 === "Archivos Activos" && cell2 === 2) {
            foundArchivosActivos = true;
          }
        }
      });

      expect(foundArchivosActivos).toBe(true);
    });

    it("should apply number formats to numeric columns", async () => {
      const buffer = await generateExcelReport(samplePositions, sampleSummary);

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);

      const worksheet = workbook.getWorksheet("Consolidado");
      expect(worksheet).toBeDefined();

      // Check quantity format (column 5)
      const row2 = worksheet!.getRow(2);
      const qtyCell = row2.getCell(5);
      expect(qtyCell.numFmt).toBe("#,##0.0000");

      // Check price format (column 6)
      const priceCell = row2.getCell(6);
      expect(priceCell.numFmt).toBe("#,##0.00");
    });

    it("should handle positions without prices", async () => {
      const positionsWithoutPrice: ConsolidatedPosition[] = [
        {
          instrumentKey: "BTC",
          symbol: "BTC",
          market: null,
          isin: null,
          currency: "USD",
          qtySum: 1.5,
          avgPrice: null,
          totalValue: null,
          components: [{ fileId: 1, fileName: "crypto.csv", qty: 1.5, price: null }],
          fileCount: 1,
        },
      ];

      const buffer = await generateExcelReport(positionsWithoutPrice, {
        activeFilesCount: 1,
        totalInstrumentsCount: 1,
        totalEstimatedValue: null,
        positionsByInstrument: 1,
        byCurrency: [{ currency: "USD", instrumentsCount: 1, totalValue: null }],
      });

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);

      const worksheet = workbook.getWorksheet("Consolidado");
      const row2 = worksheet!.getRow(2);

      // Price and total value should be null/undefined
      expect(row2.getCell(6).value).toBeNull();
      expect(row2.getCell(7).value).toBeNull();
    });

    it("should set workbook metadata", async () => {
      const buffer = await generateExcelReport(samplePositions, sampleSummary);

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);

      expect(workbook.creator).toBe("Integral");
      expect(workbook.created).toBeInstanceOf(Date);
    });

    it("should freeze header rows", async () => {
      const buffer = await generateExcelReport(samplePositions, sampleSummary);

      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);

      const consolidatedSheet = workbook.getWorksheet("Consolidado");
      expect(consolidatedSheet!.views).toBeDefined();
      expect(consolidatedSheet!.views![0].state).toBe("frozen");
      expect(consolidatedSheet!.views![0].ySplit).toBe(1);

      const detailSheet = workbook.getWorksheet("Detalle por Archivo");
      expect(detailSheet!.views).toBeDefined();
      expect(detailSheet!.views![0].state).toBe("frozen");
      expect(detailSheet!.views![0].ySplit).toBe(1);
    });
  });
});
