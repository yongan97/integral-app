import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  consolidate,
  sortConsolidated,
  filterConsolidated,
  generateSummary,
  formatQuantity,
  formatPrice,
  formatCurrency,
  getUniqueCurrencies,
  getUniqueMarkets,
  type ConsolidatedPosition,
} from "./consolidate";
import type { PositionNormalized } from "@/db/schema";

// Mock DB to avoid DATABASE_URL requirement
vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    query: {
      positionsNormalized: {
        findMany: vi.fn(),
      },
    },
  },
}));

describe("Consolidation", () => {
  describe("consolidate", () => {
    it("should consolidate positions by instrument_key", () => {
      const positions = [
        {
          id: 1,
          fileId: 1,
          fileName: "file1.csv",
          instrumentKey: "GGAL.BCBA",
          symbol: "GGAL",
          market: "BCBA",
          isin: null,
          qty: "100",
          price: "1000",
          currency: "ARS",
          asOfDate: null,
          sourceRowRef: "1:0",
          createdAt: new Date(),
        },
        {
          id: 2,
          fileId: 2,
          fileName: "file2.csv",
          instrumentKey: "GGAL.BCBA",
          symbol: "GGAL",
          market: "BCBA",
          isin: null,
          qty: "50",
          price: "1200",
          currency: "ARS",
          asOfDate: null,
          sourceRowRef: "2:0",
          createdAt: new Date(),
        },
      ] as Array<PositionNormalized & { fileName: string }>;

      const consolidated = consolidate(positions);

      expect(consolidated).toHaveLength(1);
      expect(consolidated[0].instrumentKey).toBe("GGAL.BCBA");
      expect(consolidated[0].qtySum).toBe(150);
      expect(consolidated[0].components).toHaveLength(2);
      expect(consolidated[0].fileCount).toBe(2);
    });

    it("should calculate weighted average price", () => {
      const positions = [
        {
          id: 1,
          fileId: 1,
          fileName: "file1.csv",
          instrumentKey: "GGAL.BCBA",
          symbol: "GGAL",
          market: "BCBA",
          isin: null,
          qty: "100",
          price: "1000",
          currency: "ARS",
          asOfDate: null,
          sourceRowRef: "1:0",
          createdAt: new Date(),
        },
        {
          id: 2,
          fileId: 2,
          fileName: "file2.csv",
          instrumentKey: "GGAL.BCBA",
          symbol: "GGAL",
          market: "BCBA",
          isin: null,
          qty: "100",
          price: "1200",
          currency: "ARS",
          asOfDate: null,
          sourceRowRef: "2:0",
          createdAt: new Date(),
        },
      ] as Array<PositionNormalized & { fileName: string }>;

      const consolidated = consolidate(positions);

      // Weighted average: (100*1000 + 100*1200) / 200 = 1100
      expect(consolidated[0].avgPrice).toBe(1100);
      expect(consolidated[0].totalValue).toBe(200 * 1100);
    });

    it("should handle positions without prices", () => {
      const positions = [
        {
          id: 1,
          fileId: 1,
          fileName: "file1.csv",
          instrumentKey: "GGAL.BCBA",
          symbol: "GGAL",
          market: "BCBA",
          isin: null,
          qty: "100",
          price: null,
          currency: "ARS",
          asOfDate: null,
          sourceRowRef: "1:0",
          createdAt: new Date(),
        },
        {
          id: 2,
          fileId: 2,
          fileName: "file2.csv",
          instrumentKey: "GGAL.BCBA",
          symbol: "GGAL",
          market: "BCBA",
          isin: null,
          qty: "50",
          price: null,
          currency: "ARS",
          asOfDate: null,
          sourceRowRef: "2:0",
          createdAt: new Date(),
        },
      ] as Array<PositionNormalized & { fileName: string }>;

      const consolidated = consolidate(positions);

      expect(consolidated[0].avgPrice).toBeNull();
      expect(consolidated[0].totalValue).toBeNull();
      expect(consolidated[0].qtySum).toBe(150);
    });

    it("should handle mixed prices (some null)", () => {
      const positions = [
        {
          id: 1,
          fileId: 1,
          fileName: "file1.csv",
          instrumentKey: "GGAL.BCBA",
          symbol: "GGAL",
          market: "BCBA",
          isin: null,
          qty: "100",
          price: "1000",
          currency: "ARS",
          asOfDate: null,
          sourceRowRef: "1:0",
          createdAt: new Date(),
        },
        {
          id: 2,
          fileId: 2,
          fileName: "file2.csv",
          instrumentKey: "GGAL.BCBA",
          symbol: "GGAL",
          market: "BCBA",
          isin: null,
          qty: "50",
          price: null,
          currency: "ARS",
          asOfDate: null,
          sourceRowRef: "2:0",
          createdAt: new Date(),
        },
      ] as Array<PositionNormalized & { fileName: string }>;

      const consolidated = consolidate(positions);

      // If any position lacks price, avgPrice should be null
      expect(consolidated[0].avgPrice).toBeNull();
      expect(consolidated[0].totalValue).toBeNull();
    });

    it("should consolidate multiple different instruments", () => {
      const positions = [
        {
          id: 1,
          fileId: 1,
          fileName: "file1.csv",
          instrumentKey: "GGAL.BCBA",
          symbol: "GGAL",
          market: "BCBA",
          isin: null,
          qty: "100",
          price: "1000",
          currency: "ARS",
          asOfDate: null,
          sourceRowRef: "1:0",
          createdAt: new Date(),
        },
        {
          id: 2,
          fileId: 1,
          fileName: "file1.csv",
          instrumentKey: "YPF.NYSE",
          symbol: "YPF",
          market: "NYSE",
          isin: null,
          qty: "50",
          price: "25",
          currency: "USD",
          asOfDate: null,
          sourceRowRef: "1:1",
          createdAt: new Date(),
        },
      ] as Array<PositionNormalized & { fileName: string }>;

      const consolidated = consolidate(positions);

      expect(consolidated).toHaveLength(2);
      expect(consolidated.find((p) => p.instrumentKey === "GGAL.BCBA")).toBeDefined();
      expect(consolidated.find((p) => p.instrumentKey === "YPF.NYSE")).toBeDefined();
    });
  });

  describe("sortConsolidated", () => {
    const samplePositions: ConsolidatedPosition[] = [
      {
        instrumentKey: "GGAL.BCBA",
        symbol: "GGAL",
        market: "BCBA",
        isin: null,
        currency: "ARS",
        qtySum: 100,
        avgPrice: 1000,
        totalValue: 100000,
        components: [],
        fileCount: 1,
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
        components: [],
        fileCount: 2,
      },
    ];

    it("should sort by instrumentKey ascending", () => {
      const sorted = sortConsolidated(samplePositions, "instrumentKey", "asc");
      expect(sorted[0].instrumentKey).toBe("GGAL.BCBA");
      expect(sorted[1].instrumentKey).toBe("YPF.NYSE");
    });

    it("should sort by instrumentKey descending", () => {
      const sorted = sortConsolidated(samplePositions, "instrumentKey", "desc");
      expect(sorted[0].instrumentKey).toBe("YPF.NYSE");
      expect(sorted[1].instrumentKey).toBe("GGAL.BCBA");
    });

    it("should sort by qtySum ascending", () => {
      const sorted = sortConsolidated(samplePositions, "qtySum", "asc");
      expect(sorted[0].qtySum).toBe(50);
      expect(sorted[1].qtySum).toBe(100);
    });

    it("should sort by totalValue descending", () => {
      const sorted = sortConsolidated(samplePositions, "totalValue", "desc");
      expect(sorted[0].totalValue).toBe(100000);
      expect(sorted[1].totalValue).toBe(1250);
    });

    it("should sort by fileCount", () => {
      const sorted = sortConsolidated(samplePositions, "fileCount", "desc");
      expect(sorted[0].fileCount).toBe(2);
      expect(sorted[1].fileCount).toBe(1);
    });
  });

  describe("filterConsolidated", () => {
    const samplePositions: ConsolidatedPosition[] = [
      {
        instrumentKey: "GGAL.BCBA",
        symbol: "GGAL",
        market: "BCBA",
        isin: null,
        currency: "ARS",
        qtySum: 100,
        avgPrice: 1000,
        totalValue: 100000,
        components: [],
        fileCount: 1,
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
        components: [],
        fileCount: 2,
      },
      {
        instrumentKey: "PAMP.BCBA",
        symbol: "PAMP",
        market: "BCBA",
        isin: null,
        currency: "ARS",
        qtySum: 200,
        avgPrice: null,
        totalValue: null,
        components: [],
        fileCount: 1,
      },
    ];

    it("should filter by currency", () => {
      const filtered = filterConsolidated(samplePositions, { currency: "ARS" });
      expect(filtered).toHaveLength(2);
      expect(filtered.every((p) => p.currency === "ARS")).toBe(true);
    });

    it("should filter by market", () => {
      const filtered = filterConsolidated(samplePositions, { market: "NYSE" });
      expect(filtered).toHaveLength(1);
      expect(filtered[0].market).toBe("NYSE");
    });

    it("should filter by search query", () => {
      const filtered = filterConsolidated(samplePositions, { search: "ggal" });
      expect(filtered).toHaveLength(1);
      expect(filtered[0].symbol).toBe("GGAL");
    });

    it("should filter by minQty", () => {
      const filtered = filterConsolidated(samplePositions, { minQty: 75 });
      expect(filtered).toHaveLength(2);
      expect(filtered.every((p) => p.qtySum >= 75)).toBe(true);
    });

    it("should filter by hasPrice", () => {
      const filtered = filterConsolidated(samplePositions, { hasPrice: true });
      expect(filtered).toHaveLength(2);
      expect(filtered.every((p) => p.avgPrice !== null)).toBe(true);
    });

    it("should apply multiple filters", () => {
      const filtered = filterConsolidated(samplePositions, {
        currency: "ARS",
        hasPrice: true,
      });
      expect(filtered).toHaveLength(1);
      expect(filtered[0].symbol).toBe("GGAL");
    });
  });

  describe("generateSummary", () => {
    const samplePositions: ConsolidatedPosition[] = [
      {
        instrumentKey: "GGAL.BCBA",
        symbol: "GGAL",
        market: "BCBA",
        isin: null,
        currency: "ARS",
        qtySum: 100,
        avgPrice: 1000,
        totalValue: 100000,
        components: [{ fileId: 1, fileName: "file1.csv", qty: 100, price: 1000 }],
        fileCount: 1,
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
        components: [{ fileId: 2, fileName: "file2.csv", qty: 50, price: 25 }],
        fileCount: 1,
      },
    ];

    it("should generate summary with all positions having prices", () => {
      const summary = generateSummary(samplePositions, 2);

      expect(summary.activeFilesCount).toBe(2);
      expect(summary.totalInstrumentsCount).toBe(2);
      expect(summary.positionsByInstrument).toBe(2);
      expect(summary.totalEstimatedValue).toBe(101250);
      expect(summary.byCurrency).toHaveLength(2);
    });

    it("should handle positions without prices", () => {
      const positionsWithoutPrice: ConsolidatedPosition[] = [
        ...samplePositions,
        {
          instrumentKey: "PAMP.BCBA",
          symbol: "PAMP",
          market: "BCBA",
          isin: null,
          currency: "ARS",
          qtySum: 200,
          avgPrice: null,
          totalValue: null,
          components: [{ fileId: 3, fileName: "file3.csv", qty: 200, price: null }],
          fileCount: 1,
        },
      ];

      const summary = generateSummary(positionsWithoutPrice, 3);

      expect(summary.totalEstimatedValue).toBeNull();
      expect(summary.totalInstrumentsCount).toBe(3);
    });

    it("should group by currency", () => {
      const summary = generateSummary(samplePositions, 2);

      const arsCurrency = summary.byCurrency.find((c) => c.currency === "ARS");
      const usdCurrency = summary.byCurrency.find((c) => c.currency === "USD");

      expect(arsCurrency).toBeDefined();
      expect(arsCurrency?.instrumentsCount).toBe(1);
      expect(arsCurrency?.totalValue).toBe(100000);

      expect(usdCurrency).toBeDefined();
      expect(usdCurrency?.instrumentsCount).toBe(1);
      expect(usdCurrency?.totalValue).toBe(1250);
    });
  });

  describe("Formatting helpers", () => {
    describe("formatQuantity", () => {
      it("should format quantity with default 4 decimals", () => {
        expect(formatQuantity(100.12345)).toBe("100.1235");
      });

      it("should format quantity with custom decimals", () => {
        expect(formatQuantity(100.12345, 2)).toBe("100.12");
      });

      it("should handle large numbers", () => {
        expect(formatQuantity(1000000.5)).toBe("1,000,000.5");
      });
    });

    describe("formatPrice", () => {
      it("should format price with default 2 decimals", () => {
        expect(formatPrice(1234.567)).toBe("1,234.57");
      });

      it("should format price with custom decimals", () => {
        expect(formatPrice(1234.567, "USD", 4)).toBe("1,234.5670");
      });
    });

    describe("formatCurrency", () => {
      it("should format currency with symbol", () => {
        expect(formatCurrency(1234.56, "USD")).toBe("USD 1,234.56");
        expect(formatCurrency(9876.54, "ARS")).toBe("ARS 9,876.54");
      });
    });
  });

  describe("Utility helpers", () => {
    const samplePositions: ConsolidatedPosition[] = [
      {
        instrumentKey: "GGAL.BCBA",
        symbol: "GGAL",
        market: "BCBA",
        isin: null,
        currency: "ARS",
        qtySum: 100,
        avgPrice: 1000,
        totalValue: 100000,
        components: [],
        fileCount: 1,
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
        components: [],
        fileCount: 1,
      },
      {
        instrumentKey: "PAMP.BCBA",
        symbol: "PAMP",
        market: "BCBA",
        isin: null,
        currency: "ARS",
        qtySum: 200,
        avgPrice: null,
        totalValue: null,
        components: [],
        fileCount: 1,
      },
    ];

    describe("getUniqueCurrencies", () => {
      it("should return unique currencies sorted", () => {
        const currencies = getUniqueCurrencies(samplePositions);
        expect(currencies).toEqual(["ARS", "USD"]);
      });
    });

    describe("getUniqueMarkets", () => {
      it("should return unique markets sorted", () => {
        const markets = getUniqueMarkets(samplePositions);
        expect(markets).toEqual(["BCBA", "NYSE"]);
      });

      it("should exclude null markets", () => {
        const positionsWithNull: ConsolidatedPosition[] = [
          ...samplePositions,
          {
            instrumentKey: "BTC",
            symbol: "BTC",
            market: null,
            isin: null,
            currency: "USD",
            qtySum: 1,
            avgPrice: 50000,
            totalValue: 50000,
            components: [],
            fileCount: 1,
          },
        ];

        const markets = getUniqueMarkets(positionsWithNull);
        expect(markets).toEqual(["BCBA", "NYSE"]);
        expect(markets).not.toContain(null);
      });
    });
  });
});
