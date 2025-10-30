/**
 * Script to generate XLSX fixture file
 * Run with: npx tsx scripts/generate-xlsx-fixture.ts
 */

import * as XLSX from "xlsx";
import * as fs from "fs";
import * as path from "path";

const data = [
  {
    "Símbolo": "GGAL",
    "Mercado": "BCBA",
    "Qty": 150,
    "Price": 285.5,
    "Currency": "ARS",
    "Fecha Corte": "2025-01-15",
  },
  {
    "Símbolo": "YPF",
    "Mercado": "BCBA",
    "Qty": 80,
    "Price": 12500.0,
    "Currency": "ARS",
    "Fecha Corte": "2025-01-15",
  },
  {
    "Símbolo": "PAMP",
    "Mercado": "BCBA",
    "Qty": 200,
    "Price": 550.0,
    "Currency": "ARS",
    "Fecha Corte": "2025-01-15",
  },
  {
    "Símbolo": "AL30",
    "Mercado": "MAE",
    "Qty": 1000,
    "Price": 350.75,
    "Currency": "USD",
    "Fecha Corte": "2025-01-15",
  },
  {
    "Símbolo": "GD30",
    "Mercado": "MAE",
    "Qty": 500,
    "Price": 425.3,
    "Currency": "USD",
    "Fecha Corte": "2025-01-15",
  },
  {
    "Símbolo": "AAPL",
    "Mercado": "NYSE",
    "Qty": 25,
    "Price": 178.5,
    "Currency": "USD",
    "Fecha Corte": "2025-01-15",
  },
  {
    "Símbolo": "BBAR",
    "Mercado": "BCBA",
    "Qty": 300,
    "Price": 620.0,
    "Currency": "ARS",
    "Fecha Corte": "2025-01-15",
  },
  {
    "Símbolo": "TXAR",
    "Mercado": "BCBA",
    "Qty": 450,
    "Price": 89.25,
    "Currency": "ARS",
    "Fecha Corte": "2025-01-15",
  },
];

// Create workbook and worksheet
const workbook = XLSX.utils.book_new();
const worksheet = XLSX.utils.json_to_sheet(data);

// Add worksheet to workbook
XLSX.utils.book_append_sheet(workbook, worksheet, "Posiciones");

// Write to file
const outputPath = path.join(__dirname, "..", "tests", "fixtures", "banco-b-cartera.xlsx");
XLSX.writeFile(workbook, outputPath);

console.log(`✅ XLSX fixture created at: ${outputPath}`);
