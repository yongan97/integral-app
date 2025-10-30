"use client";

import { useState, useEffect } from "react";
import type { ConsolidatedPosition, SortField, SortOrder } from "@/lib/domain";
import { formatQuantity, formatPrice, formatCurrency } from "@/lib/domain";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

interface FileStats {
  fileId: number;
  totalRaw: number;
  totalNormalized: number;
  parsingErrors: number;
  hasErrors: boolean;
  errorRate: number;
}

interface PositionsTableProps {
  positions: ConsolidatedPosition[];
  onSort?: (field: SortField, order: SortOrder) => void;
  loading?: boolean;
}

export function PositionsTable({ positions, onSort, loading = false }: PositionsTableProps) {
  const [sortField, setSortField] = useState<SortField>("instrumentKey");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [fileStats, setFileStats] = useState<Map<number, FileStats>>(new Map());
  const [statsLoading, setStatsLoading] = useState(false);

  // Fetch file stats for all files referenced in positions
  useEffect(() => {
    if (positions.length === 0) return;

    const fetchFileStats = async () => {
      setStatsLoading(true);
      try {
        // Get unique file IDs from all position components
        const fileIds = new Set<number>();
        positions.forEach((pos) => {
          pos.components.forEach((comp) => {
            fileIds.add(comp.fileId);
          });
        });

        if (fileIds.size === 0) return;

        // Fetch stats for all files
        const response = await fetch("/api/files?includeStats=true");
        if (!response.ok) throw new Error("Failed to fetch file stats");

        const data = await response.json();
        if (data.success && data.data) {
          const statsMap = new Map<number, FileStats>();
          data.data.forEach((file: { id: number; stats: FileStats | null }) => {
            if (file.stats && fileIds.has(file.id)) {
              statsMap.set(file.id, file.stats);
            }
          });
          setFileStats(statsMap);
        }
      } catch (error) {
        console.error("Error fetching file stats:", error);
      } finally {
        setStatsLoading(false);
      }
    };

    fetchFileStats();
  }, [positions]);

  const handleSort = (field: SortField) => {
    let newOrder: SortOrder = "asc";

    if (sortField === field) {
      // Toggle order if same field
      newOrder = sortOrder === "asc" ? "desc" : "asc";
    }

    setSortField(field);
    setSortOrder(newOrder);

    if (onSort) {
      onSort(field, newOrder);
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return (
        <svg
          className="w-4 h-4 ml-1 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
          />
        </svg>
      );
    }

    return sortOrder === "asc" ? (
      <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Posiciones Consolidadas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 bg-muted animate-pulse rounded" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (positions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Posiciones Consolidadas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No hay posiciones consolidadas.</p>
            <p className="text-sm mt-2">
              Asegúrate de tener archivos activos con posiciones normalizadas.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Posiciones Consolidadas ({positions.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th
                  className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort("instrumentKey")}
                >
                  <div className="flex items-center">
                    Instrumento
                    <SortIcon field="instrumentKey" />
                  </div>
                </th>
                <th
                  className="text-left p-3 font-medium cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort("symbol")}
                >
                  <div className="flex items-center">
                    Symbol
                    <SortIcon field="symbol" />
                  </div>
                </th>
                <th className="text-left p-3 font-medium">Market</th>
                <th className="text-left p-3 font-medium">ISIN</th>
                <th
                  className="text-right p-3 font-medium cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort("qtySum")}
                >
                  <div className="flex items-center justify-end">
                    Cantidad
                    <SortIcon field="qtySum" />
                  </div>
                </th>
                <th className="text-right p-3 font-medium">Precio Avg</th>
                <th
                  className="text-right p-3 font-medium cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort("totalValue")}
                >
                  <div className="flex items-center justify-end">
                    Valor Total
                    <SortIcon field="totalValue" />
                  </div>
                </th>
                <th className="text-center p-3 font-medium">Moneda</th>
                <th
                  className="text-center p-3 font-medium cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort("fileCount")}
                >
                  <div className="flex items-center justify-center">
                    Fuentes
                    <SortIcon field="fileCount" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {positions.map((position) => (
                <tr key={position.instrumentKey} className="border-b hover:bg-muted/30">
                  <td className="p-3 font-mono text-xs">{position.instrumentKey}</td>
                  <td className="p-3">{position.symbol || "-"}</td>
                  <td className="p-3">{position.market || "-"}</td>
                  <td className="p-3 text-xs text-muted-foreground">{position.isin || "-"}</td>
                  <td className="p-3 text-right font-mono">
                    {formatQuantity(position.qtySum)}
                  </td>
                  <td className="p-3 text-right font-mono">
                    {position.avgPrice !== null
                      ? formatPrice(position.avgPrice, position.currency)
                      : "-"}
                  </td>
                  <td className="p-3 text-right font-mono font-semibold">
                    {position.totalValue !== null
                      ? formatCurrency(position.totalValue, position.currency)
                      : "-"}
                  </td>
                  <td className="p-3 text-center">
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-primary/10 text-primary">
                      {position.currency}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <details className="inline-block">
                      <summary className="cursor-pointer text-primary hover:underline">
                        {position.fileCount} {position.fileCount === 1 ? "archivo" : "archivos"}
                      </summary>
                      <div className="absolute z-10 mt-2 p-3 bg-popover border rounded-lg shadow-lg min-w-[250px] max-w-[400px]">
                        <div className="text-xs space-y-2">
                          {position.components.map((comp, idx) => {
                            const stats = fileStats.get(comp.fileId);
                            const hasErrors = stats && stats.hasErrors;

                            return (
                              <div key={idx} className="space-y-1">
                                <div className="flex items-center justify-between gap-4">
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <span className="text-muted-foreground truncate">
                                      {comp.fileName}
                                    </span>
                                    {hasErrors && (
                                      <div className="group/tooltip relative flex-shrink-0">
                                        <div className="flex items-center gap-1 px-1.5 py-0.5 bg-red-100 text-red-700 rounded-full text-[10px]">
                                          <AlertCircle className="h-2.5 w-2.5" />
                                          <span>{stats.parsingErrors}</span>
                                        </div>

                                        {/* Tooltip */}
                                        <div className="absolute left-0 top-full mt-1 z-50 invisible group-hover/tooltip:visible opacity-0 group-hover/tooltip:opacity-100 transition-opacity pointer-events-none">
                                          <div className="bg-popover border rounded-lg shadow-lg p-2 text-[10px] w-48">
                                            <p className="font-semibold text-red-700 mb-1">
                                              Errores de Normalización
                                            </p>
                                            <div className="space-y-0.5 text-muted-foreground">
                                              <div className="flex justify-between">
                                                <span>Parseadas:</span>
                                                <span className="font-mono">{stats.totalRaw}</span>
                                              </div>
                                              <div className="flex justify-between">
                                                <span>Normalizadas:</span>
                                                <span className="font-mono">{stats.totalNormalized}</span>
                                              </div>
                                              <div className="flex justify-between text-red-700 font-semibold">
                                                <span>Errores:</span>
                                                <span className="font-mono">{stats.parsingErrors}</span>
                                              </div>
                                              <div className="flex justify-between text-[9px] pt-0.5 border-t">
                                                <span>Tasa:</span>
                                                <span className="font-mono">{stats.errorRate.toFixed(1)}%</span>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                  <span className="font-mono whitespace-nowrap">
                                    {formatQuantity(comp.qty, 2)}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
