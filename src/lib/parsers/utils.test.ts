import { describe, it, expect } from "vitest";
import {
  normalizeNumber,
  normalizeDate,
  normalizeString,
  normalizeColumnName,
  isEmptyRow,
  autoNormalize,
} from "./utils";

describe("Parser Utils", () => {
  describe("normalizeNumber", () => {
    it("should handle basic numbers", () => {
      expect(normalizeNumber(123)).toBe(123);
      expect(normalizeNumber("456")).toBe(456);
      expect(normalizeNumber("123.45")).toBe(123.45);
    });

    it("should handle negative numbers", () => {
      expect(normalizeNumber(-100)).toBe(-100);
      expect(normalizeNumber("-200")).toBe(-200);
    });

    it("should handle numbers with parentheses as negative", () => {
      expect(normalizeNumber("(100)")).toBe(-100);
      expect(normalizeNumber("(1,234.56)")).toBe(-1234.56);
    });

    it("should handle US format (comma thousands, dot decimal)", () => {
      expect(normalizeNumber("1,234.56")).toBe(1234.56);
      expect(normalizeNumber("1,234,567.89")).toBe(1234567.89);
    });

    it("should handle Argentine format (dot thousands, comma decimal)", () => {
      expect(normalizeNumber("1.234,56")).toBe(1234.56);
      expect(normalizeNumber("1.234.567,89")).toBe(1234567.89);
    });

    it("should handle currency symbols", () => {
      expect(normalizeNumber("$1,234.56")).toBe(1234.56);
      expect(normalizeNumber("€1.234,56")).toBe(1234.56);
      expect(normalizeNumber("£999.99")).toBe(999.99);
    });

    it("should handle percentages", () => {
      expect(normalizeNumber("50%")).toBe(0.5);
      expect(normalizeNumber("12.5%")).toBe(0.125);
      expect(normalizeNumber("-5%")).toBe(-0.05);
    });

    it("should return null for invalid values", () => {
      expect(normalizeNumber(null)).toBeNull();
      expect(normalizeNumber(undefined)).toBeNull();
      expect(normalizeNumber("")).toBeNull();
      expect(normalizeNumber("N/A")).toBeNull();
      expect(normalizeNumber("not a number")).toBeNull();
    });

    it("should handle NaN", () => {
      expect(normalizeNumber(NaN)).toBeNull();
    });
  });

  describe("normalizeDate", () => {
    it("should handle ISO date strings", () => {
      const result = normalizeDate("2023-12-31");
      expect(result).not.toBeNull();
      expect(result).toContain("2023-12-31");
    });

    it("should handle dd/mm/yyyy format", () => {
      const result = normalizeDate("31/12/2023");
      expect(result).not.toBeNull();
      expect(result).toContain("2023-12-31");
    });

    it("should handle dd-mm-yyyy format", () => {
      const result = normalizeDate("31-12-2023");
      expect(result).not.toBeNull();
      expect(result).toContain("2023-12-31");
    });

    it("should handle Date objects", () => {
      const date = new Date("2023-12-31T10:30:00Z");
      const result = normalizeDate(date);
      expect(result).not.toBeNull();
      expect(result).toContain("2023-12-31");
    });

    it("should handle timestamps", () => {
      const timestamp = new Date("2023-12-31").getTime();
      const result = normalizeDate(timestamp);
      expect(result).not.toBeNull();
      expect(result).toContain("2023-12-31");
    });

    it("should return null for invalid dates", () => {
      expect(normalizeDate(null)).toBeNull();
      expect(normalizeDate(undefined)).toBeNull();
      expect(normalizeDate("")).toBeNull();
      expect(normalizeDate("not a date")).toBeNull();
      expect(normalizeDate("N/A")).toBeNull();
    });

    it("should handle invalid Date objects", () => {
      const invalidDate = new Date("invalid");
      expect(normalizeDate(invalidDate)).toBeNull();
    });
  });

  describe("normalizeString", () => {
    it("should trim strings", () => {
      expect(normalizeString("  hello  ")).toBe("hello");
      expect(normalizeString("\tworld\n")).toBe("world");
    });

    it("should handle numbers as strings", () => {
      expect(normalizeString(123)).toBe("123");
    });

    it("should return null for empty strings", () => {
      expect(normalizeString("")).toBeNull();
      expect(normalizeString("   ")).toBeNull();
    });

    it("should return null for N/A values", () => {
      expect(normalizeString("N/A")).toBeNull();
      expect(normalizeString("n/a")).toBeNull();
      expect(normalizeString("-")).toBeNull();
    });

    it("should return null for null/undefined", () => {
      expect(normalizeString(null)).toBeNull();
      expect(normalizeString(undefined)).toBeNull();
    });
  });

  describe("normalizeColumnName", () => {
    it("should normalize column names", () => {
      expect(normalizeColumnName("First Name")).toBe("first_name");
      expect(normalizeColumnName("Age (years)")).toBe("age_years");
      expect(normalizeColumnName("City/Town")).toBe("citytown");
    });

    it("should remove special characters", () => {
      expect(normalizeColumnName("Column#1")).toBe("column1");
      expect(normalizeColumnName("Col@umn$2")).toBe("column2");
    });

    it("should handle multiple spaces", () => {
      // Multiple spaces are replaced with underscores (one per space)
      expect(normalizeColumnName("First  Name")).toBe("first_name");
    });

    it("should handle already normalized names", () => {
      expect(normalizeColumnName("column_name")).toBe("column_name");
    });
  });

  describe("isEmptyRow", () => {
    it("should detect empty rows", () => {
      expect(isEmptyRow({})).toBe(true);
      expect(isEmptyRow({ a: null, b: null })).toBe(true);
      expect(isEmptyRow({ a: "", b: "  " })).toBe(true);
      expect(isEmptyRow({ a: undefined, b: null, c: "" })).toBe(true);
    });

    it("should detect non-empty rows", () => {
      expect(isEmptyRow({ a: "value" })).toBe(false);
      expect(isEmptyRow({ a: 0 })).toBe(false);
      expect(isEmptyRow({ a: false })).toBe(false);
      expect(isEmptyRow({ a: null, b: "value" })).toBe(false);
    });
  });

  describe("autoNormalize", () => {
    it("should detect and normalize numbers", () => {
      expect(autoNormalize("123")).toBe(123);
      expect(autoNormalize("1,234.56")).toBe(1234.56);
      expect(autoNormalize("$99.99")).toBe(99.99);
    });

    it("should return strings when not a number", () => {
      expect(autoNormalize("hello")).toBe("hello");
      expect(autoNormalize("abc123")).toBe("abc123");
    });

    it("should handle null/undefined", () => {
      expect(autoNormalize(null)).toBeNull();
      expect(autoNormalize(undefined)).toBeNull();
      expect(autoNormalize("")).toBeNull();
    });

    it("should preserve numbers", () => {
      expect(autoNormalize(123)).toBe(123);
    });

    it("should handle mixed cases", () => {
      expect(autoNormalize("  hello  ")).toBe("hello");
      expect(autoNormalize("N/A")).toBeNull();
    });
  });
});
