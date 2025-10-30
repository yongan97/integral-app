"use client";

import { useState } from "react";
import { FileText, Calendar, HardDrive, Hash, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface FileStats {
  fileId: number;
  totalRaw: number;
  totalNormalized: number;
  parsingErrors: number;
  hasErrors: boolean;
  errorRate: number;
}

interface FileItem {
  id: number;
  name: string;
  hash: string;
  mime: string;
  size: number;
  uploadedAt: string;
  enabled: boolean;
  storageKey: string | null;
  stats?: FileStats | null;
}

interface FilesListProps {
  files: FileItem[];
  onFileUpdated?: (updatedFile: FileItem) => void;
  className?: string;
}

export function FilesList({ files, onFileUpdated, className }: FilesListProps) {
  const [updatingFiles, setUpdatingFiles] = useState<Set<number>>(new Set());

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("es-AR", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const handleToggleEnabled = async (fileId: number, currentEnabled: boolean) => {
    setUpdatingFiles((prev) => new Set(prev).add(fileId));

    try {
      const response = await fetch(`/api/files/${fileId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ enabled: !currentEnabled }),
      });

      if (!response.ok) {
        throw new Error(`Error al actualizar archivo: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success && data.file) {
        toast.success(
          `Archivo ${data.file.enabled ? "habilitado" : "deshabilitado"}`
        );
        if (onFileUpdated) {
          onFileUpdated(data.file);
        }
      } else {
        throw new Error(data.error || "Error desconocido");
      }
    } catch (error) {
      console.error("Toggle error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al actualizar archivo. Intente nuevamente."
      );
    } finally {
      setUpdatingFiles((prev) => {
        const next = new Set(prev);
        next.delete(fileId);
        return next;
      });
    }
  };

  if (files.length === 0) {
    return (
      <div
        className={cn(
          "text-center py-12 border rounded-lg border-dashed",
          className
        )}
      >
        <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <p className="text-sm text-muted-foreground">
          No hay archivos cargados
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      {files.map((file) => {
        const isUpdating = updatingFiles.has(file.id);

        return (
          <div
            key={file.id}
            className={cn(
              "border rounded-lg p-4 transition-all",
              !file.enabled && "opacity-50 bg-muted/30"
            )}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <h3 className="font-medium text-sm truncate">{file.name}</h3>

                  {/* Error Badge */}
                  {file.stats && file.stats.hasErrors && (
                    <div className="group relative">
                      <div className="flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs">
                        <AlertCircle className="h-3 w-3" />
                        <span>{file.stats.parsingErrors}</span>
                      </div>

                      {/* Tooltip */}
                      <div className="absolute left-0 top-full mt-1 z-50 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="bg-popover border rounded-lg shadow-lg p-3 text-xs w-64">
                          <p className="font-semibold text-red-700 mb-2">
                            Errores de Normalización
                          </p>
                          <div className="space-y-1 text-muted-foreground">
                            <div className="flex justify-between">
                              <span>Filas parseadas:</span>
                              <span className="font-mono">{file.stats.totalRaw}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Normalizadas:</span>
                              <span className="font-mono">{file.stats.totalNormalized}</span>
                            </div>
                            <div className="flex justify-between text-red-700 font-semibold">
                              <span>Errores:</span>
                              <span className="font-mono">{file.stats.parsingErrors}</span>
                            </div>
                            <div className="flex justify-between text-xs pt-1 border-t">
                              <span>Tasa de error:</span>
                              <span className="font-mono">{file.stats.errorRate.toFixed(1)}%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <HardDrive className="h-3 w-3" />
                    <span>{formatFileSize(file.size)}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3 w-3" />
                    <span>{formatDate(file.uploadedAt)}</span>
                  </div>

                  <div className="flex items-center gap-1.5 col-span-1 md:col-span-2">
                    <Hash className="h-3 w-3" />
                    <span className="font-mono text-[10px] truncate">
                      {file.hash}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {isUpdating ? (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                ) : (
                  <Switch
                    checked={file.enabled}
                    onCheckedChange={() =>
                      handleToggleEnabled(file.id, file.enabled)
                    }
                    disabled={isUpdating}
                  />
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
