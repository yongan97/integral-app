import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST } from "./route";
import { filesRepo } from "@/lib/data";
import { uploadFile } from "@/lib/storage";
import { hashBuffer } from "@/lib/utils/hashing";

// Mock dependencies
vi.mock("@/lib/data", () => ({
  filesRepo: {
    getByHash: vi.fn(),
    create: vi.fn(),
    getAll: vi.fn(),
  },
}));

vi.mock("@/lib/storage", () => ({
  uploadFile: vi.fn(),
}));

vi.mock("@/lib/utils/hashing", () => ({
  hashBuffer: vi.fn(),
}));

describe("POST /api/files/upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("should return 400 if no files are provided", async () => {
    const formData = new FormData();
    const request = new Request("http://localhost:3000/api/files/upload", {
      method: "POST",
      body: formData,
    });

    const response = await POST(request as any);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error).toBe("No files provided");
  });

  it("should detect and handle duplicate files", async () => {
    const mockFile = new File(["test content"], "test.csv", {
      type: "text/csv",
    });
    const mockHash = "abc123hash";
    const existingFile = {
      id: 1,
      name: "test.csv",
      hash: mockHash,
      size: 12,
      uploadedAt: new Date(),
      enabled: true,
      storageKey: "test-key",
      mime: "text/csv",
    };

    vi.mocked(hashBuffer).mockReturnValue(mockHash);
    vi.mocked(filesRepo.getByHash).mockResolvedValue(existingFile);
    vi.mocked(filesRepo.getAll).mockResolvedValue([existingFile]);

    const formData = new FormData();
    formData.append("files", mockFile);

    const request = new Request("http://localhost:3000/api/files/upload", {
      method: "POST",
      body: formData,
    });

    const response = await POST(request as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.results).toHaveLength(1);
    expect(data.results[0].file?.isDuplicate).toBe(true);
    expect(vi.mocked(uploadFile)).not.toHaveBeenCalled(); // Should not upload duplicate
  });

  it("should upload new file successfully", async () => {
    const mockFile = new File(["new content"], "new.csv", {
      type: "text/csv",
    });
    const mockHash = "newfilehash";
    const newFile = {
      id: 2,
      name: "new.csv",
      hash: mockHash,
      size: 11,
      uploadedAt: new Date(),
      enabled: true,
      storageKey: "new-storage-key",
      mime: "text/csv",
    };

    vi.mocked(hashBuffer).mockReturnValue(mockHash);
    vi.mocked(filesRepo.getByHash).mockResolvedValue(undefined); // No duplicate
    vi.mocked(uploadFile).mockResolvedValue({
      success: true,
      storageKey: "new-storage-key",
    });
    vi.mocked(filesRepo.create).mockResolvedValue(newFile);
    vi.mocked(filesRepo.getAll).mockResolvedValue([newFile]);

    const formData = new FormData();
    formData.append("files", mockFile);

    const request = new Request("http://localhost:3000/api/files/upload", {
      method: "POST",
      body: formData,
    });

    const response = await POST(request as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.results).toHaveLength(1);
    expect(data.results[0].success).toBe(true);
    expect(data.results[0].file?.isDuplicate).toBe(false);
    expect(vi.mocked(uploadFile)).toHaveBeenCalledOnce();
    expect(vi.mocked(filesRepo.create)).toHaveBeenCalledWith({
      name: "new.csv",
      hash: mockHash,
      mime: "text/csv",
      size: 11,
      storageKey: "new-storage-key",
      enabled: true,
    });
  });

  it("should handle storage upload failure", async () => {
    const mockFile = new File(["fail content"], "fail.csv", {
      type: "text/csv",
    });
    const mockHash = "failhash";

    vi.mocked(hashBuffer).mockReturnValue(mockHash);
    vi.mocked(filesRepo.getByHash).mockResolvedValue(undefined);
    vi.mocked(uploadFile).mockResolvedValue({
      success: false,
      error: "Storage error",
    });
    vi.mocked(filesRepo.getAll).mockResolvedValue([]);

    const formData = new FormData();
    formData.append("files", mockFile);

    const request = new Request("http://localhost:3000/api/files/upload", {
      method: "POST",
      body: formData,
    });

    const response = await POST(request as any);
    const data = await response.json();

    expect(response.status).toBe(207); // Multi-Status
    expect(data.success).toBe(false);
    expect(data.results).toHaveLength(1);
    expect(data.results[0].success).toBe(false);
    expect(data.results[0].error).toContain("Storage error");
    expect(vi.mocked(filesRepo.create)).not.toHaveBeenCalled();
  });

  it("should handle multiple files with mixed results", async () => {
    const file1 = new File(["content 1"], "file1.csv", { type: "text/csv" });
    const file2 = new File(["content 2"], "file2.csv", { type: "text/csv" });

    vi.mocked(hashBuffer)
      .mockReturnValueOnce("hash1")
      .mockReturnValueOnce("hash2");

    // First file is duplicate
    vi.mocked(filesRepo.getByHash)
      .mockResolvedValueOnce({
        id: 1,
        name: "file1.csv",
        hash: "hash1",
        size: 9,
        uploadedAt: new Date(),
        enabled: true,
        storageKey: "key1",
        mime: "text/csv",
      })
      .mockResolvedValueOnce(undefined); // Second file is new

    // Second file uploads successfully
    vi.mocked(uploadFile).mockResolvedValue({
      success: true,
      storageKey: "key2",
    });

    vi.mocked(filesRepo.create).mockResolvedValue({
      id: 2,
      name: "file2.csv",
      hash: "hash2",
      size: 9,
      uploadedAt: new Date(),
      enabled: true,
      storageKey: "key2",
      mime: "text/csv",
    });

    vi.mocked(filesRepo.getAll).mockResolvedValue([]);

    const formData = new FormData();
    formData.append("files", file1);
    formData.append("files", file2);

    const request = new Request("http://localhost:3000/api/files/upload", {
      method: "POST",
      body: formData,
    });

    const response = await POST(request as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.results).toHaveLength(2);
    expect(data.results[0].file?.isDuplicate).toBe(true);
    expect(data.results[1].file?.isDuplicate).toBe(false);
  });

  it("should use default MIME type if not provided", async () => {
    const mockFile = new File(["content"], "file.unknown", { type: "" });
    const mockHash = "hash123";

    vi.mocked(hashBuffer).mockReturnValue(mockHash);
    vi.mocked(filesRepo.getByHash).mockResolvedValue(undefined);
    vi.mocked(uploadFile).mockResolvedValue({
      success: true,
      storageKey: "key",
    });
    vi.mocked(filesRepo.create).mockResolvedValue({
      id: 1,
      name: "file.unknown",
      hash: mockHash,
      size: 7,
      uploadedAt: new Date(),
      enabled: true,
      storageKey: "key",
      mime: "application/octet-stream",
    });
    vi.mocked(filesRepo.getAll).mockResolvedValue([]);

    const formData = new FormData();
    formData.append("files", mockFile);

    const request = new Request("http://localhost:3000/api/files/upload", {
      method: "POST",
      body: formData,
    });

    await POST(request as any);

    expect(vi.mocked(filesRepo.create)).toHaveBeenCalledWith(
      expect.objectContaining({
        mime: "application/octet-stream",
      })
    );
  });
});
