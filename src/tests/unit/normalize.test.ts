import { describe, it, expect } from "vitest";
import { normalizeTransaction } from "@/lib/domain/normalize";
import type { RawTransaction } from "@/lib/types";

describe("normalizeTransaction", () => {
  it("should normalize a valid transaction", () => {
    const raw: RawTransaction = {
      date: "2024-01-15",
      description: "Compra de GGAL",
      amount: 1000,
      type: "debit",
      ticker: "ggal",
      quantity: 10,
      price: 100,
    };

    const normalized = normalizeTransaction(raw);

    expect(normalized).not.toBeNull();
    expect(normalized?.ticker).toBe("GGAL");
    expect(normalized?.amount).toBe("1000.00");
    expect(normalized?.type).toBe("debit");
  });

  it("should return null for invalid date", () => {
    const raw: RawTransaction = {
      date: "invalid-date",
      description: "Test",
      amount: 100,
    };

    const normalized = normalizeTransaction(raw);
    expect(normalized).toBeNull();
  });

  it("should return null for invalid amount", () => {
    const raw: RawTransaction = {
      date: "2024-01-15",
      description: "Test",
      amount: "not-a-number",
    };

    const normalized = normalizeTransaction(raw);
    expect(normalized).toBeNull();
  });
});
