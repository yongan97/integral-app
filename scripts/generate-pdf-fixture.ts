/**
 * Script to generate PDF fixture file
 * Run with: npx tsx scripts/generate-pdf-fixture.ts
 */

import PDFDocument from "pdfkit";
import * as fs from "fs";
import * as path from "path";

const outputPath = path.join(__dirname, "..", "tests", "fixtures", "sociedad-c-cartera.pdf");

// Create PDF document
const doc = new PDFDocument({ margin: 50 });

// Pipe to file
doc.pipe(fs.createWriteStream(outputPath));

// Header
doc
  .fontSize(20)
  .text("SOCIEDAD C S.A.", { align: "center" })
  .fontSize(14)
  .text("Cartera de Inversiones", { align: "center" })
  .moveDown()
  .fontSize(10)
  .text(`Fecha de corte: 15/01/2025`, { align: "center" })
  .moveDown(2);

// Table header
doc
  .fontSize(12)
  .text("Posiciones Consolidadas", { underline: true })
  .moveDown();

// Table data
const positions = [
  { isin: "ARGGAL010004", symbol: "GGAL", qty: 150, currency: "ARS" },
  { isin: "ARYPFD010003", symbol: "YPF", qty: 80, currency: "ARS" },
  { isin: "ARPAMP010001", symbol: "PAMP", qty: 200, currency: "ARS" },
  { isin: "ARARGE3203F8", symbol: "AL30", qty: 1000, currency: "USD" },
  { isin: "ARARGE3203G6", symbol: "GD30", qty: 500, currency: "USD" },
  { isin: "US0378331005", symbol: "AAPL", qty: 25, currency: "USD" },
  { isin: "ARBBAR010001", symbol: "BBAR", qty: 300, currency: "ARS" },
  { isin: "ARTXAR010005", symbol: "TXAR", qty: 450, currency: "ARS" },
  { isin: "ARCOME010008", symbol: "COME", qty: 175, currency: "ARS" },
];

// Draw table
const tableTop = doc.y;
const colWidths = {
  isin: 140,
  symbol: 80,
  qty: 80,
  currency: 80,
};

// Table header
doc.fontSize(10).font("Helvetica-Bold");
let x = 50;
doc.text("ISIN", x, tableTop, { width: colWidths.isin, continued: false });
x += colWidths.isin;
doc.text("Símbolo", x, tableTop, { width: colWidths.symbol, continued: false });
x += colWidths.symbol;
doc.text("Cantidad", x, tableTop, { width: colWidths.qty, align: "right", continued: false });
x += colWidths.qty;
doc.text("Moneda", x, tableTop, { width: colWidths.currency, align: "center", continued: false });

// Draw line under header
doc
  .moveTo(50, tableTop + 15)
  .lineTo(50 + colWidths.isin + colWidths.symbol + colWidths.qty + colWidths.currency, tableTop + 15)
  .stroke();

// Table rows
doc.font("Helvetica");
let currentY = tableTop + 25;

positions.forEach((pos, index) => {
  if (currentY > 700) {
    // New page if needed
    doc.addPage();
    currentY = 50;
  }

  x = 50;
  doc.text(pos.isin, x, currentY, { width: colWidths.isin, continued: false });
  x += colWidths.isin;
  doc.text(pos.symbol, x, currentY, { width: colWidths.symbol, continued: false });
  x += colWidths.symbol;
  doc.text(pos.qty.toString(), x, currentY, { width: colWidths.qty, align: "right", continued: false });
  x += colWidths.qty;
  doc.text(pos.currency, x, currentY, { width: colWidths.currency, align: "center", continued: false });

  currentY += 20;
});

// Footer
doc
  .moveDown(3)
  .fontSize(8)
  .text("Este documento es confidencial y de uso exclusivo de SOCIEDAD C S.A.", {
    align: "center",
  });

// Finalize PDF
doc.end();

console.log(`✅ PDF fixture created at: ${outputPath}`);
