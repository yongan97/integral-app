import { describe, it, expect } from "vitest";
import { formatCurrency, formatPercent, formatBytes } from "@/lib/utils/formatting";

describe("formatCurrency", () => {
  it("should format currency correctly", () => {
    const result = formatCurrency(1234.56, "ARS");
    expect(result).toContain("1");
    expect(result).toContain("234");
    expect(result).toContain("56");
  });
});

describe("formatPercent", () => {
  it("should format positive percentage", () => {
    const result = formatPercent(12.34);
    expect(result).toBe("+12.34%");
  });

  it("should format negative percentage", () => {
    const result = formatPercent(-5.67);
    expect(result).toBe("-5.67%");
  });
});

describe("formatBytes", () => {
  it("should format bytes to KB", () => {
    const result = formatBytes(1024);
    expect(result).toBe("1 KB");
  });

  it("should format bytes to MB", () => {
    const result = formatBytes(1048576);
    expect(result).toBe("1 MB");
  });
});
