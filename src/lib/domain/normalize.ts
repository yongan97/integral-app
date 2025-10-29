import type { RawTransaction, NormalizedTransaction } from "@/lib/types";
import { parse, isValid, format } from "date-fns";

/**
 * Normaliza transacciones raw a formato estándar
 */
export function normalizeTransaction(raw: RawTransaction): NormalizedTransaction | null {
  try {
    // Parse date
    let date: Date;
    if (typeof raw.date === "string") {
      // Try common date formats
      const formats = [
        "yyyy-MM-dd",
        "dd/MM/yyyy",
        "MM/dd/yyyy",
        "yyyy/MM/dd",
        "dd-MM-yyyy",
      ];

      date = new Date(raw.date);
      if (!isValid(date)) {
        for (const fmt of formats) {
          const parsed = parse(raw.date, fmt, new Date());
          if (isValid(parsed)) {
            date = parsed;
            break;
          }
        }
      }

      if (!isValid(date)) {
        console.error(`Invalid date: ${raw.date}`);
        return null;
      }
    } else {
      date = raw.date;
    }

    // Normalize amount
    const amount = typeof raw.amount === "string" ? raw.amount : String(raw.amount);
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) {
      console.error(`Invalid amount: ${amount}`);
      return null;
    }

    // Determine type
    let type: "debit" | "credit" = raw.type || (numAmount >= 0 ? "credit" : "debit");

    // Normalize quantity and price
    const quantity = raw.quantity ? String(raw.quantity) : undefined;
    const price = raw.price ? String(raw.price) : undefined;

    // Metadata
    const metadata = raw.metadata ? JSON.stringify(raw.metadata) : undefined;

    return {
      date,
      description: raw.description.trim(),
      amount: Math.abs(numAmount).toFixed(2),
      type,
      ticker: raw.ticker?.toUpperCase().trim(),
      quantity,
      price,
      category: raw.category,
      metadata,
    };
  } catch (error) {
    console.error("Error normalizing transaction:", error);
    return null;
  }
}

/**
 * Normaliza múltiples transacciones
 */
export function normalizeTransactions(
  transactions: RawTransaction[]
): NormalizedTransaction[] {
  return transactions
    .map((raw) => normalizeTransaction(raw))
    .filter((t): t is NormalizedTransaction => t !== null);
}
