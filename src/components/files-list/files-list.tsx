"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, Trash2, CheckCircle, AlertCircle, Clock } from "lucide-react";
import type { ParsedFile } from "@/lib/types";

// Mock data - en producción viene de la DB
const mockFiles: ParsedFile[] = [
  {
    id: "1",
    name: "galicia-enero-2024.csv",
    type: "csv",
    size: 45600,
    hash: "abc123",
    uploadedAt: new Date("2024-01-15"),
    status: "completed",
  },
  {
    id: "2",
    name: "santander-portfolio.xlsx",
    type: "xlsx",
    size: 128000,
    hash: "def456",
    uploadedAt: new Date("2024-01-10"),
    status: "completed",
  },
  {
    id: "3",
    name: "byma-resumen.pdf",
    type: "pdf",
    size: 256000,
    hash: "ghi789",
    uploadedAt: new Date("2024-01-05"),
    status: "processing",
  },
];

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
  const files = mockFiles; // TODO: Fetch from API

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
        <CardTitle className="text-base">Archivos Recientes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {files.map((file) => {
            const StatusIcon = statusConfig[file.status].icon;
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
                      className={`w-4 h-4 ${statusConfig[file.status].className}`}
                    />
                    <span
                      className={`text-xs font-medium ${statusConfig[file.status].className}`}
                    >
                      {statusConfig[file.status].label}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 ml-4">
                  <Button size="sm" variant="ghost">
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost">
                    <Trash2 className="w-4 h-4" />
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
