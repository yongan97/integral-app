import { describe, it, expect, vi, beforeEach } from "vitest";
import { inferMapping, normalizeRows, type ColumnMapping } from "./normalize";
import type { ParsedRow } from "@/lib/parsers";

// Mock DB repos to avoid DATABASE_URL requirement
vi.mock("@/lib/data", () => ({
  positionsRawRepo: {},
  positionsNormalizedRepo: {},
  instrumentsMapRepo: {},
  filesRepo: {},
}));

describe("Column Mapping", () => {
  describe("inferMapping", () => {
    it("should map standard English column names", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "GGAL",
          market: "BCBA",
          qty: 100,
          price: 1234.56,
          currency: "ARS",
        },
      ];

      const mapping = inferMapping(rows);

      expect(mapping.ticker).toBe("ticker");
      expect(mapping.symbol).toBe("ticker"); // Alias
      expect(mapping.market).toBe("market");
      expect(mapping.qty).toBe("qty");
      expect(mapping.price).toBe("price");
      expect(mapping.currency).toBe("currency");
    });

    it("should map Spanish column names", () => {
      const rows: ParsedRow[] = [
        {
          símbolo: "YPF",
          mercado: "NYSE",
          cantidad: 50,
          precio: 25.5,
          moneda: "USD",
        },
      ];

      const mapping = inferMapping(rows);

      expect(mapping.symbol).toBe("símbolo");
      expect(mapping.ticker).toBe("símbolo"); // Alias
      expect(mapping.market).toBe("mercado");
      expect(mapping.qty).toBe("cantidad");
      expect(mapping.price).toBe("precio");
      expect(mapping.currency).toBe("moneda");
    });

    it("should map alternative column names", () => {
      const rows: ParsedRow[] = [
        {
          especie: "PAMP",
          plaza: "BCBA",
          tenencia: 200,
          cotización: 567.89,
          divisa: "ARS",
        },
      ];

      const mapping = inferMapping(rows);

      expect(mapping.ticker).toBe("especie");
      expect(mapping.market).toBe("plaza");
      expect(mapping.qty).toBe("tenencia");
      expect(mapping.price).toBe("cotización");
      expect(mapping.currency).toBe("divisa");
    });

    it("should detect ISIN column", () => {
      const rows: ParsedRow[] = [
        {
          isin: "US0378331005",
          qty: 10,
          currency: "USD",
        },
      ];

      const mapping = inferMapping(rows);

      expect(mapping.isin).toBe("isin");
    });

    it("should detect date column variations", () => {
      const testCases = [
        { date: "2023-12-31", expected: "date" },
        { fecha: "2023-12-31", expected: "fecha" },
        { as_of_date: "2023-12-31", expected: "as_of_date" },
        { fecha_posicion: "2023-12-31", expected: "fecha_posicion" },
      ];

      for (const testCase of testCases) {
        const rows: ParsedRow[] = [
          {
            ticker: "TEST",
            qty: 1,
            currency: "USD",
            ...testCase,
          },
        ];

        const mapping = inferMapping(rows);
        expect(mapping.date || mapping.asOfDate).toBe(testCase.expected);
      }
    });

    it("should handle missing columns gracefully", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "GGAL",
          qty: 100,
          currency: "ARS",
          // No market, price, date
        },
      ];

      const mapping = inferMapping(rows);

      expect(mapping.ticker).toBe("ticker");
      expect(mapping.qty).toBe("qty");
      expect(mapping.currency).toBe("currency");
      expect(mapping.market).toBeUndefined();
      expect(mapping.price).toBeUndefined();
      expect(mapping.date).toBeUndefined();
    });

    it("should return empty mapping for empty rows", () => {
      const rows: ParsedRow[] = [];
      const mapping = inferMapping(rows);
      expect(mapping).toEqual({});
    });

    it("should handle case-insensitive matching", () => {
      const rows: ParsedRow[] = [
        {
          TICKER: "GGAL",
          Market: "BCBA",
          QTY: 100,
          CURRENCY: "ARS",
        },
      ];

      const mapping = inferMapping(rows);

      expect(mapping.ticker).toBe("TICKER");
      expect(mapping.market).toBe("Market");
      expect(mapping.qty).toBe("QTY");
      expect(mapping.currency).toBe("CURRENCY");
    });

    it("should detect quantity aliases", () => {
      const testCases = [
        { quantity: 100 },
        { cantidad: 100 },
        { shares: 100 },
        { saldo: 100 },
      ];

      for (const testCase of testCases) {
        const rows: ParsedRow[] = [
          {
            ticker: "TEST",
            currency: "USD",
            ...testCase,
          },
        ];

        const mapping = inferMapping(rows);
        const colName = Object.keys(testCase)[0];
        expect(mapping.qty || mapping.quantity).toBe(colName);
      }
    });
  });

  describe("normalizeRows", () => {
    it("should normalize basic position data", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "GGAL",
          market: "BCBA",
          qty: 100,
          price: 1234.56,
          currency: "ARS",
        },
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        market: "market",
        qty: "qty",
        price: "price",
        currency: "currency",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized).toHaveLength(1);
      expect(normalized[0]).toMatchObject({
        fileId: 1,
        symbol: "GGAL",
        market: "BCBA",
        qty: 100,
        price: 1234.56,
        currency: "ARS",
        sourceRowRef: "1:0",
      });
    });

    it("should generate instrument_key from ISIN when available", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "AAPL",
          isin: "US0378331005",
          qty: 10,
          currency: "USD",
        },
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        isin: "isin",
        qty: "qty",
        currency: "currency",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized[0].instrumentKey).toBe("US0378331005");
      expect(normalized[0].isin).toBe("US0378331005");
    });

    it("should generate instrument_key from symbol + market", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "GGAL",
          market: "BCBA",
          qty: 100,
          currency: "ARS",
        },
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        market: "market",
        qty: "qty",
        currency: "currency",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized[0].instrumentKey).toBe("GGAL.BCBA");
    });

    it("should generate instrument_key from symbol only", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "BTCUSD",
          qty: 0.5,
          currency: "USD",
        },
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        qty: "qty",
        currency: "currency",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized[0].instrumentKey).toBe("BTCUSD");
      expect(normalized[0].market).toBeNull();
    });

    it("should skip rows with missing required fields", () => {
      const rows: ParsedRow[] = [
        { ticker: "GGAL", qty: 100, currency: "ARS" }, // Valid
        { ticker: "YPF", currency: "USD" }, // Missing qty
        { ticker: "PAMP", qty: 50 }, // Missing currency
        { qty: 75, currency: "ARS" }, // Missing symbol
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        qty: "qty",
        currency: "currency",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized).toHaveLength(1);
      expect(normalized[0].symbol).toBe("GGAL");
    });

    it("should handle null prices gracefully", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "GGAL",
          qty: 100,
          price: null,
          currency: "ARS",
        },
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        qty: "qty",
        price: "price",
        currency: "currency",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized[0].price).toBeNull();
    });

    it("should normalize dates to ISO format", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "GGAL",
          qty: 100,
          currency: "ARS",
          date: "31/12/2023",
        },
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        qty: "qty",
        currency: "currency",
        date: "date",
        asOfDate: "date",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized[0].asOfDate).not.toBeNull();
      expect(normalized[0].asOfDate).toContain("2023-12-31");
    });

    it("should handle multiple rows correctly", () => {
      const rows: ParsedRow[] = [
        { ticker: "GGAL", market: "BCBA", qty: 100, currency: "ARS" },
        { ticker: "YPF", market: "NYSE", qty: 50, currency: "USD" },
        { ticker: "PAMP", market: "BCBA", qty: 200, currency: "ARS" },
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        market: "market",
        qty: "qty",
        currency: "currency",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized).toHaveLength(3);
      expect(normalized[0].sourceRowRef).toBe("1:0");
      expect(normalized[1].sourceRowRef).toBe("1:1");
      expect(normalized[2].sourceRowRef).toBe("1:2");
    });

    it("should handle string numbers for qty and price", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "GGAL",
          qty: "100",
          price: "1234.56",
          currency: "ARS",
        },
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        qty: "qty",
        price: "price",
        currency: "currency",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized[0].qty).toBe(100);
      expect(normalized[0].price).toBe(1234.56);
    });

    it("should uppercase instrument_key", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "ggal",
          market: "bcba",
          qty: 100,
          currency: "ARS",
        },
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        market: "market",
        qty: "qty",
        currency: "currency",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      // instrument_key is uppercased for consistency
      expect(normalized[0].instrumentKey).toBe("GGAL.BCBA");
      // Original values are preserved as-is
      expect(normalized[0].symbol).toBe("ggal");
      expect(normalized[0].market).toBe("bcba");
    });

    it("should skip rows with invalid qty", () => {
      const rows: ParsedRow[] = [
        { ticker: "GGAL", qty: 100, currency: "ARS" }, // Valid
        { ticker: "YPF", qty: "invalid", currency: "USD" }, // Invalid qty
        { ticker: "PAMP", qty: NaN, currency: "ARS" }, // NaN qty
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        qty: "qty",
        currency: "currency",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized).toHaveLength(1);
      expect(normalized[0].symbol).toBe("GGAL");
    });

    it("should handle empty rows array", () => {
      const rows: ParsedRow[] = [];
      const mapping: ColumnMapping = {};
      const normalized = normalizeRows(rows, mapping, 1);
      expect(normalized).toHaveLength(0);
    });

    it("should preserve all fields in normalized output", () => {
      const rows: ParsedRow[] = [
        {
          ticker: "GGAL",
          market: "BCBA",
          isin: "ARGGAL000006",
          qty: 100,
          price: 1234.56,
          currency: "ARS",
          date: "2023-12-31",
        },
      ];

      const mapping: ColumnMapping = {
        ticker: "ticker",
        symbol: "ticker",
        market: "market",
        isin: "isin",
        qty: "qty",
        price: "price",
        currency: "currency",
        date: "date",
        asOfDate: "date",
      };

      const normalized = normalizeRows(rows, mapping, 1);

      expect(normalized[0]).toMatchObject({
        fileId: 1,
        instrumentKey: "ARGGAL000006", // ISIN takes priority
        symbol: "GGAL",
        market: "BCBA",
        isin: "ARGGAL000006",
        qty: 100,
        price: 1234.56,
        currency: "ARS",
        sourceRowRef: "1:0",
      });
      expect(normalized[0].asOfDate).toContain("2023-12-31");
    });
  });
});
