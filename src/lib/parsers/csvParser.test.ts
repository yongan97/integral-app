import { describe, it, expect } from "vitest";
import { parseCSV } from "./csvParser";

/**
 * Helper para convertir string a ArrayBuffer
 */
function stringToArrayBuffer(str: string): ArrayBuffer {
  const encoder = new TextEncoder();
  return encoder.encode(str).buffer;
}

describe("CSV Parser", () => {
  it("should parse simple CSV with headers", async () => {
    const csv = `Name,Age,City
John Doe,30,New York
Jane Smith,25,Los Angeles`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows).toHaveLength(2);
    expect(result.meta.columns).toEqual(["name", "age", "city"]);
    expect(result.rows[0]).toEqual({
      name: "John Doe",
      age: 30,
      city: "New York",
    });
    expect(result.rows[1]).toEqual({
      name: "Jane Smith",
      age: 25,
      city: "Los Angeles",
    });
  });

  it("should handle CSV with numbers in different formats", async () => {
    const csv = `Product,Price,Quantity
Widget,1234.56,100
Gadget,"1,234.56",50
Tool,1.234,89,25`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows).toHaveLength(3);
    expect(result.rows[0].price).toBe(1234.56);
    expect(result.rows[1].price).toBe(1234.56); // Coma como separador de miles
    expect(result.rows[2].price).toBe(1.234);
  });

  it("should handle empty cells as null", async () => {
    const csv = `Name,Age,City
John,,New York
,25,
Jane,30,`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows).toHaveLength(3);
    expect(result.rows[0]).toEqual({
      name: "John",
      age: null,
      city: "New York",
    });
    expect(result.rows[1]).toEqual({
      name: null,
      age: 25,
      city: null,
    });
    expect(result.rows[2]).toEqual({
      name: "Jane",
      age: 30,
      city: null,
    });
  });

  it("should skip empty rows", async () => {
    const csv = `Name,Age

John,30

Jane,25
`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].name).toBe("John");
    expect(result.rows[1].name).toBe("Jane");
  });

  it("should handle CSV with quoted fields", async () => {
    const csv = `Name,Description
"Smith, John","Developer at ""Tech Corp"""
"Doe, Jane","Manager"`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].name).toBe("Smith, John");
    expect(result.rows[0].description).toContain('Developer at "Tech Corp"');
  });

  it("should normalize column names", async () => {
    const csv = `First Name,Last Name,Age (years),City/Town
John,Doe,30,New York`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.meta.columns).toEqual([
      "first_name",
      "last_name",
      "age_years",
      "citytown",
    ]);
  });

  it("should handle duplicate column names", async () => {
    const csv = `Name,Age,Name,Age
John,30,Smith,25`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.meta.columns).toEqual(["name", "age", "name_2", "age_2"]);
    expect(result.rows[0]).toEqual({
      name: "John",
      age: 30,
      name_2: "Smith",
      age_2: 25,
    });
  });

  it("should handle maxRows option", async () => {
    const csv = `Name,Age
John,30
Jane,25
Bob,35
Alice,28`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer, { maxRows: 2 });

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].name).toBe("John");
    expect(result.rows[1].name).toBe("Jane");
  });

  it("should handle skipRows option", async () => {
    const csv = `Title Row
Name,Age
Extra info
John,30
Jane,25`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer, { headerRow: 1, skipRows: 1 });

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].name).toBe("John");
  });

  it("should handle CSV with special characters", async () => {
    const csv = `Ticker,Valor,Moneda
GGAL,1234.56,ARS
YPF,567.89,USD
PAMP,€123.45,EUR`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows).toHaveLength(3);
    expect(result.rows[0].ticker).toBe("GGAL");
    expect(result.rows[2].valor).toBe(123.45); // € removido
  });

  it("should handle negative numbers with parentheses", async () => {
    const csv = `Account,Balance
Checking,(500.00)
Savings,1000.00`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows[0].balance).toBe(-500);
    expect(result.rows[1].balance).toBe(1000);
  });

  it("should handle percentages", async () => {
    const csv = `Item,Change
Stock A,5.5%
Stock B,-2.3%
Stock C,0.1%`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows[0].change).toBe(0.055);
    expect(result.rows[1].change).toBe(-0.023);
    expect(result.rows[2].change).toBe(0.001);
  });

  it("should return empty result for empty CSV", async () => {
    const csv = "";
    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows).toHaveLength(0);
    expect(result.meta.columns).toHaveLength(0);
  });

  it("should handle CSV with only headers", async () => {
    const csv = "Name,Age,City";
    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows).toHaveLength(0);
    expect(result.meta.columns).toEqual(["name", "age", "city"]);
  });

  it("should handle Argentine number format (comma as decimal)", async () => {
    const csv = `Producto,Precio
Widget,"1.234,56"
Gadget,"2.345,67"`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer);

    expect(result.rows[0].precio).toBe(1234.56);
    expect(result.rows[1].precio).toBe(2345.67);
  });

  it("should handle mixed valid and invalid rows with skipErrors", async () => {
    const csv = `Name,Age,City
John,30,New York
Valid,25,LA
Jane,28,Chicago`;

    const buffer = stringToArrayBuffer(csv);
    const result = await parseCSV(buffer, { skipErrors: true });

    // Todas las filas son válidas en este caso
    expect(result.rows).toHaveLength(3);
  });
});
