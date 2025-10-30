import { expect, vi } from "vitest";

// Mock environment variables for unit tests
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "postgresql://mock:mock@localhost:5432/mock";
}

// Mock database module before any imports
vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    query: vi.fn(),
  },
}));
