"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileCheck, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface UploadResult {
  success: boolean;
  file?: {
    id: number;
    name: string;
    hash: string;
    size: number;
    isDuplicate: boolean;
  };
  error?: string;
}

interface UploadResponse {
  success: boolean;
  results: UploadResult[];
  files: Array<{
    id: number;
    name: string;
    hash: string;
    size: number;
    uploadedAt: string;
    enabled: boolean;
  }>;
  message: string;
}

interface DropZoneProps {
  onUploadComplete?: (response: UploadResponse) => void;
  className?: string;
}

export function DropZone({ onUploadComplete, className }: DropZoneProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string[]>([]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) {
        toast.error("No se seleccionaron archivos válidos");
        return;
      }

      setUploading(true);
      setUploadProgress([]);

      try {
        const formData = new FormData();
        acceptedFiles.forEach((file) => {
          formData.append("files", file);
          setUploadProgress((prev) => [...prev, `Preparando ${file.name}...`]);
        });

        const response = await fetch("/api/files/upload", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Error al subir archivos: ${response.statusText}`);
        }

        const data: UploadResponse = await response.json();

        // Show results
        const successCount = data.results.filter((r) => r.success).length;
        const errorCount = data.results.filter((r) => !r.success).length;
        const duplicateCount = data.results.filter(
          (r) => r.success && r.file?.isDuplicate
        ).length;

        if (successCount > 0) {
          toast.success(
            `${successCount} archivo(s) procesado(s) correctamente${
              duplicateCount > 0 ? ` (${duplicateCount} duplicado(s))` : ""
            }`
          );
        }

        if (errorCount > 0) {
          data.results
            .filter((r) => !r.success)
            .forEach((r) => {
              toast.error(r.error || "Error desconocido");
            });
        }

        // Call callback with full response
        if (onUploadComplete) {
          onUploadComplete(data);
        }
      } catch (error) {
        console.error("Upload error:", error);
        toast.error(
          error instanceof Error
            ? error.message
            : "Error al subir archivos. Intente nuevamente."
        );
      } finally {
        setUploading(false);
        setUploadProgress([]);
      }
    },
    [onUploadComplete]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } =
    useDropzone({
      onDrop,
      disabled: uploading,
      multiple: true,
      accept: {
        "text/csv": [".csv"],
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
          ".xlsx",
        ],
        "application/vnd.ms-excel": [".xls"],
        "application/pdf": [".pdf"],
      },
    });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "border-2 border-dashed rounded-lg p-8 text-center transition-all cursor-pointer",
        isDragActive && !isDragReject && "border-primary bg-primary/5",
        isDragReject && "border-destructive bg-destructive/5",
        !isDragActive && !uploading && "border-muted-foreground/25 hover:border-primary/50",
        uploading && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      <input {...getInputProps()} />

      <div className="flex flex-col items-center justify-center gap-4">
        {uploading ? (
          <>
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <div className="space-y-2">
              <p className="text-sm font-medium">Subiendo archivos...</p>
              {uploadProgress.length > 0 && (
                <div className="text-xs text-muted-foreground space-y-1">
                  {uploadProgress.map((msg, idx) => (
                    <p key={idx}>{msg}</p>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : isDragReject ? (
          <>
            <AlertCircle className="h-12 w-12 text-destructive" />
            <p className="text-sm font-medium text-destructive">
              Tipo de archivo no soportado
            </p>
            <p className="text-xs text-muted-foreground">
              Solo se aceptan archivos CSV, XLSX, XLS y PDF
            </p>
          </>
        ) : isDragActive ? (
          <>
            <FileCheck className="h-12 w-12 text-primary" />
            <p className="text-sm font-medium">Suelta los archivos aquí...</p>
          </>
        ) : (
          <>
            <Upload className="h-12 w-12 text-muted-foreground" />
            <div className="space-y-2">
              <p className="text-sm font-medium">
                Arrastra archivos aquí o haz clic para seleccionar
              </p>
              <p className="text-xs text-muted-foreground">
                Soporta archivos CSV, XLSX, XLS y PDF
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
