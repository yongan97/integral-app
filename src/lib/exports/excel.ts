import ExcelJS from "exceljs";
import type { Transaction, Account, Holding } from "@/db/schema";
import { format } from "date-fns";

interface ExcelExportOptions {
  filename: string;
  sheetName?: string;
  includeMetadata?: boolean;
}

export async function exportTransactionsToExcel(
  transactions: Transaction[],
  options: ExcelExportOptions
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(options.sheetName || "Transactions");

  // Add metadata
  if (options.includeMetadata) {
    worksheet.addRow(["Report Generated:", format(new Date(), "yyyy-MM-dd HH:mm:ss")]);
    worksheet.addRow([]);
  }

  // Add headers
  const headers = [
    "Date",
    "Description",
    "Type",
    "Amount",
    "Category",
    "Ticker",
    "Quantity",
    "Price",
  ];

  const headerRow = worksheet.addRow(headers);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE0E0E0" },
  };

  // Add data
  transactions.forEach((tx) => {
    worksheet.addRow([
      format(new Date(tx.date), "yyyy-MM-dd"),
      tx.description,
      tx.type,
      tx.amount,
      tx.category || "",
      tx.ticker || "",
      tx.quantity || "",
      tx.price || "",
    ]);
  });

  // Auto-fit columns
  worksheet.columns.forEach((column) => {
    if (column) {
      column.width = 15;
    }
  });

  // Generate buffer
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function exportHoldingsToExcel(
  holdings: Holding[],
  options: ExcelExportOptions
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(options.sheetName || "Holdings");

  // Add metadata
  if (options.includeMetadata) {
    worksheet.addRow(["Report Generated:", format(new Date(), "yyyy-MM-dd HH:mm:ss")]);
    worksheet.addRow([]);
  }

  // Add headers
  const headers = [
    "Ticker",
    "Quantity",
    "Average Price",
    "Current Price",
    "Total Cost",
    "Current Value",
    "Gain/Loss",
    "Gain/Loss %",
    "Last Updated",
  ];

  const headerRow = worksheet.addRow(headers);
  headerRow.font = { bold: true };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE0E0E0" },
  };

  // Add data
  holdings.forEach((holding) => {
    const quantity = parseFloat(holding.quantity);
    const avgPrice = parseFloat(holding.averagePrice);
    const currentPrice = holding.currentPrice ? parseFloat(holding.currentPrice) : avgPrice;

    const totalCost = quantity * avgPrice;
    const currentValue = quantity * currentPrice;
    const gainLoss = currentValue - totalCost;
    const gainLossPercent = (gainLoss / totalCost) * 100;

    worksheet.addRow([
      holding.ticker,
      quantity,
      avgPrice,
      currentPrice,
      totalCost,
      currentValue,
      gainLoss,
      gainLossPercent.toFixed(2) + "%",
      format(new Date(holding.lastUpdated), "yyyy-MM-dd"),
    ]);
  });

  // Auto-fit columns
  worksheet.columns.forEach((column) => {
    if (column) {
      column.width = 15;
    }
  });

  // Generate buffer
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
