import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import { parseXLSX } from "./xlsxParser";

/**
 * Helper para crear un XLSX simple en memoria
 */
function createXLSXBuffer(data: unknown[][]): ArrayBuffer {
  const worksheet = XLSX.utils.aoa_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

  // XLSX.write con type:"buffer" retorna Buffer en Node
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
  // Convertir Buffer a ArrayBuffer
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer;
}

describe("XLSX Parser", () => {
  it("should parse simple XLSX with headers", async () => {
    const data = [
      ["Name", "Age", "City"],
      ["John Doe", 30, "New York"],
      ["Jane Smith", 25, "Los Angeles"],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows).toHaveLength(2);
    expect(result.meta.columns).toEqual(["name", "age", "city"]);
    expect(result.rows[0]).toEqual({
      name: "John Doe",
      age: 30,
      city: "New York",
    });
  });

  it("should handle XLSX with numbers", async () => {
    const data = [
      ["Product", "Price", "Quantity"],
      ["Widget", 1234.56, 100],
      ["Gadget", 567.89, 50],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].price).toBe(1234.56);
    expect(result.rows[0].quantity).toBe(100);
  });

  it("should handle empty cells as null", async () => {
    const data = [
      ["Name", "Age", "City"],
      ["John", null, "New York"],
      [null, 25, null],
      ["Jane", 30, null],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows).toHaveLength(3);
    expect(result.rows[0].age).toBeNull();
    expect(result.rows[1].name).toBeNull();
    expect(result.rows[1].city).toBeNull();
  });

  it("should skip empty rows", async () => {
    const data = [
      ["Name", "Age"],
      ["John", 30],
      [null, null], // Empty row
      ["Jane", 25],
      [null, null], // Empty row
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].name).toBe("John");
    expect(result.rows[1].name).toBe("Jane");
  });

  it("should normalize column names", async () => {
    const data = [
      ["First Name", "Last Name", "Age (years)", "City/Town"],
      ["John", "Doe", 30, "New York"],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.meta.columns).toEqual([
      "first_name",
      "last_name",
      "age_years",
      "citytown",
    ]);
  });

  it("should handle duplicate column names", async () => {
    const data = [
      ["Name", "Age", "Name", "Age"],
      ["John", 30, "Smith", 25],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.meta.columns).toEqual(["name", "age", "name_2", "age_2"]);
    expect(result.rows[0]).toEqual({
      name: "John",
      age: 30,
      name_2: "Smith",
      age_2: 25,
    });
  });

  it("should handle maxRows option", async () => {
    const data = [
      ["Name", "Age"],
      ["John", 30],
      ["Jane", 25],
      ["Bob", 35],
      ["Alice", 28],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer, { maxRows: 2 });

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].name).toBe("John");
    expect(result.rows[1].name).toBe("Jane");
  });

  it("should handle skipRows option", async () => {
    const data = [
      ["Title Row"],
      ["Name", "Age"],
      ["Extra info"],
      ["John", 30],
      ["Jane", 25],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer, { headerRow: 1, skipRows: 1 });

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].name).toBe("John");
    expect(result.rows[1].name).toBe("Jane");
  });

  it("should handle negative numbers", async () => {
    const data = [
      ["Account", "Balance"],
      ["Checking", -500.0],
      ["Savings", 1000.0],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows[0].balance).toBe(-500);
    expect(result.rows[1].balance).toBe(1000);
  });

  it("should handle boolean values", async () => {
    const data = [
      ["Name", "Active"],
      ["John", true],
      ["Jane", false],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    // Booleans se convierten a string
    expect(result.rows[0].active).toBe("TRUE");
    expect(result.rows[1].active).toBe("FALSE");
  });

  it("should handle formulas (returns calculated value)", async () => {
    const data = [
      ["Value1", "Value2", "Sum"],
      [10, 20, 30], // En un XLSX real, la tercera celda sería =A2+B2
      [5, 15, 20],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows[0].sum).toBe(30);
    expect(result.rows[1].sum).toBe(20);
  });

  it("should return empty result for empty worksheet", async () => {
    const data: unknown[][] = [];
    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows).toHaveLength(0);
    expect(result.meta.columns).toHaveLength(0);
  });

  it("should handle XLSX with only headers", async () => {
    const data = [["Name", "Age", "City"]];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows).toHaveLength(0);
    expect(result.meta.columns).toEqual(["name", "age", "city"]);
  });

  it("should handle mixed data types", async () => {
    const data = [
      ["Name", "Value", "Active", "Date"],
      ["Item1", 123, true, "2023-12-31"],
      ["Item2", "456.78", false, "2024-01-01"],
      ["Item3", null, "yes", null],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows).toHaveLength(3);
    expect(result.rows[0].value).toBe(123);
    expect(result.rows[1].value).toBe(456.78);
    expect(result.rows[2].value).toBeNull();
  });

  it("should handle large numbers without precision loss", async () => {
    const data = [
      ["Ticker", "Shares", "Price"],
      ["GGAL", 1000000, 1234.567890123],
      ["YPF", 500000, 9876.543210987],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows[0].shares).toBe(1000000);
    // Note: JavaScript numbers have precision limits
    expect(result.rows[0].price).toBeCloseTo(1234.567890123, 6);
  });

  it("should handle special characters in cells", async () => {
    const data = [
      ["Symbol", "Name"],
      ["$AAPL", "Apple Inc."],
      ["€GOOGL", "Alphabet (Google)"],
      ["¥MSFT", "Microsoft™"],
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows).toHaveLength(3);
    expect(result.rows[0].symbol).toBe("$AAPL");
    expect(result.rows[2].name).toBe("Microsoft™");
  });

  it("should handle rows with varying column counts", async () => {
    const data = [
      ["Col1", "Col2", "Col3"],
      ["A", "B", "C"],
      ["D", "E"], // Missing Col3
      ["F"], // Missing Col2 and Col3
    ];

    const buffer = createXLSXBuffer(data);
    const result = await parseXLSX(buffer);

    expect(result.rows).toHaveLength(3);
    expect(result.rows[1].col3).toBeNull();
    expect(result.rows[2].col2).toBeNull();
    expect(result.rows[2].col3).toBeNull();
  });
});
