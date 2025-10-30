"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, Trash2, CheckCircle, AlertCircle, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface FileFromDB {
  id: number;
  name: string;
  mime: string;
  size: number;
  hash: string;
  uploadedAt: Date;
  enabled: boolean;
}

const statusConfig = {
  completed: {
    icon: CheckCircle,
    label: "Completado",
    className: "text-green-500",
  },
  processing: {
    icon: Clock,
    label: "Procesando",
    className: "text-yellow-500",
  },
  error: {
    icon: AlertCircle,
    label: "Error",
    className: "text-red-500",
  },
  pending: {
    icon: Clock,
    label: "Pendiente",
    className: "text-gray-500",
  },
};

export function FilesList() {
  const [files, setFiles] = useState<FileFromDB[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [totalInstruments, setTotalInstruments] = useState<number>(0);

  // Fetch files and summary data
  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch files
        const filesResponse = await fetch("/api/files");
        if (!filesResponse.ok) {
          throw new Error("Failed to fetch files");
        }
        const filesData = await filesResponse.json();
        if (filesData.success) {
          setFiles(filesData.data.map((file: any) => ({
            ...file,
            uploadedAt: new Date(file.uploadedAt),
          })));
        }

        // Fetch summary for total instruments
        const summaryResponse = await fetch("/api/summary");
        if (summaryResponse.ok) {
          const summaryData = await summaryResponse.json();
          if (summaryData.success) {
            setTotalInstruments(summaryData.data.totalInstruments || 0);
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Error al cargar los archivos");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  // Handle delete
  async function handleDelete(fileId: number) {
    if (!confirm("¿Estás seguro que querés eliminar este archivo?")) {
      return;
    }

    setDeletingId(fileId);
    try {
      const response = await fetch(`/api/files/${fileId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete file");
      }

      const data = await response.json();
      if (data.success) {
        setFiles(files.filter((f) => f.id !== fileId));
        toast.success("Archivo eliminado correctamente");

        // Update total instruments count after deletion
        const summaryResponse = await fetch("/api/summary");
        if (summaryResponse.ok) {
          const summaryData = await summaryResponse.json();
          if (summaryData.success) {
            setTotalInstruments(summaryData.data.totalInstruments || 0);
          }
        }
      } else {
        throw new Error(data.error || "Failed to delete file");
      }
    } catch (error) {
      console.error("Error deleting file:", error);
      toast.error("Error al eliminar el archivo");
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center text-muted-foreground">
            <Loader2 className="w-12 h-12 mx-auto mb-3 opacity-50 animate-spin" />
            <p>Cargando archivos...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (files.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No hay archivos procesados</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Archivos Recientes</CardTitle>
          {totalInstruments > 0 && (
            <span className="text-sm text-muted-foreground font-normal">
              Instrumentos {files.length > 1 ? "totales " : ""}leídos:{" "}
              <span className="font-semibold text-foreground">{totalInstruments}</span>
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {files.map((file) => {
            const isDeleting = deletingId === file.id;
            const status = file.enabled ? "completed" : "pending";
            const StatusIcon = statusConfig[status].icon;

            return (
              <div
                key={file.id}
                className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <FileText className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(2)} KB •{" "}
                      {file.uploadedAt.toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusIcon
                      className={`w-4 h-4 ${statusConfig[status].className}`}
                    />
                    <span
                      className={`text-xs font-medium ${statusConfig[status].className}`}
                    >
                      {statusConfig[status].label}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 ml-4">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={isDeleting}
                    onClick={() => {
                      // TODO: Implement download functionality
                      toast.info("Función de descarga próximamente");
                    }}
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={isDeleting}
                    onClick={() => handleDelete(file.id)}
                  >
                    {isDeleting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
