import { describe, it, expect } from "vitest";
import { hashBuffer, hashString, generateId } from "./hashing";

describe("hashing utilities", () => {
  describe("hashBuffer", () => {
    it("should generate consistent SHA256 hash for the same buffer", () => {
      const buffer1 = Buffer.from("test content");
      const buffer2 = Buffer.from("test content");

      const hash1 = hashBuffer(buffer1);
      const hash2 = hashBuffer(buffer2);

      expect(hash1).toBe(hash2);
      expect(hash1).toHaveLength(64); // SHA256 produces 64 hex characters
    });

    it("should generate different hashes for different content", () => {
      const buffer1 = Buffer.from("content 1");
      const buffer2 = Buffer.from("content 2");

      const hash1 = hashBuffer(buffer1);
      const hash2 = hashBuffer(buffer2);

      expect(hash1).not.toBe(hash2);
    });

    it("should work with ArrayBuffer", () => {
      const arrayBuffer = new Uint8Array([1, 2, 3, 4, 5]).buffer;
      const hash = hashBuffer(arrayBuffer);

      expect(hash).toHaveLength(64);
      expect(typeof hash).toBe("string");
    });

    it("should generate known hash for known input", () => {
      const buffer = Buffer.from("hello world");
      const hash = hashBuffer(buffer);

      // SHA256 hash of "hello world"
      expect(hash).toBe(
        "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9"
      );
    });

    it("should be case-sensitive", () => {
      const buffer1 = Buffer.from("Hello");
      const buffer2 = Buffer.from("hello");

      const hash1 = hashBuffer(buffer1);
      const hash2 = hashBuffer(buffer2);

      expect(hash1).not.toBe(hash2);
    });
  });

  describe("hashString", () => {
    it("should generate consistent SHA256 hash for the same string", () => {
      const hash1 = hashString("test string");
      const hash2 = hashString("test string");

      expect(hash1).toBe(hash2);
      expect(hash1).toHaveLength(64);
    });

    it("should generate different hashes for different strings", () => {
      const hash1 = hashString("string 1");
      const hash2 = hashString("string 2");

      expect(hash1).not.toBe(hash2);
    });

    it("should generate known hash for known input", () => {
      const hash = hashString("hello");

      // SHA256 hash of "hello"
      expect(hash).toBe(
        "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824"
      );
    });
  });

  describe("generateId", () => {
    it("should generate unique IDs", () => {
      const id1 = generateId();
      const id2 = generateId();

      expect(id1).not.toBe(id2);
    });

    it("should generate IDs with expected format (timestamp-random)", () => {
      const id = generateId();
      const parts = id.split("-");

      expect(parts).toHaveLength(2);
      expect(parts[0]).toBeTruthy(); // timestamp part
      expect(parts[1]).toBeTruthy(); // random part
      expect(parts[1].length).toBe(7); // random part is 7 chars
    });

    it("should generate IDs that are strings", () => {
      const id = generateId();
      expect(typeof id).toBe("string");
    });

    it("should generate multiple unique IDs in quick succession", () => {
      const ids = new Set();
      for (let i = 0; i < 100; i++) {
        ids.add(generateId());
      }

      expect(ids.size).toBe(100); // All unique
    });
  });
});
