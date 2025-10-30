"use client";

import { useEffect, useState, useCallback } from "react";
import { SummaryCards, PositionsTable, ConsolidationChart } from "@/components/portfolio";
import {
  consolidate,
  sortConsolidated,
  filterConsolidated,
  generateSummary,
  type ConsolidatedPosition,
  type ConsolidationSummary,
  type SortField,
  type SortOrder,
} from "@/lib/domain";
import type { PositionNormalized } from "@/db/schema";

export default function ConsolidationPage() {
  const [loading, setLoading] = useState(true);
  const [positions, setPositions] = useState<ConsolidatedPosition[]>([]);
  const [filteredPositions, setFilteredPositions] = useState<ConsolidatedPosition[]>([]);
  const [summary, setSummary] = useState<ConsolidationSummary | null>(null);
  const [activeFilesCount, setActiveFilesCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  // Export loading states
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCurrency, setSelectedCurrency] = useState<string>("");
  const [selectedMarket, setSelectedMarket] = useState<string>("");

  // Sort state
  const [sortField, setSortField] = useState<SortField>("instrumentKey");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  // Load and consolidate positions
  const loadPositions = useCallback(async () => {
    try {
      setLoading(true);

      // Get active files count
      const filesResponse = await fetch("/api/files?includeDisabled=false");
      const filesData = await filesResponse.json();

      if (!filesData.success) {
        throw new Error(filesData.error || "Failed to fetch files");
      }

      const files = filesData.data;
      setActiveFilesCount(files.length);

      // Get and consolidate positions
      const positionsResponse = await fetch("/api/positions/active");
      const positionsData = await positionsResponse.json();

      if (!positionsData.success) {
        throw new Error(positionsData.error || "Failed to fetch positions");
      }

      const activePositions = positionsData.data as Array<
        PositionNormalized & { fileName: string }
      >;
      const consolidated = consolidate(activePositions);

      setPositions(consolidated);

      // Generate summary
      const summaryData = generateSummary(consolidated, files.length);
      setSummary(summaryData);
    } catch (error) {
      console.error("Error loading positions:", error);
      alert("Error al cargar los datos. Por favor recarga la página.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Apply filters and sort
  useEffect(() => {
    let result = [...positions];

    // Apply filters
    result = filterConsolidated(result, {
      search: searchQuery || undefined,
      currency: selectedCurrency || undefined,
      market: selectedMarket || undefined,
    });

    // Apply sort
    result = sortConsolidated(result, sortField, sortOrder);

    setFilteredPositions(result);
  }, [positions, searchQuery, selectedCurrency, selectedMarket, sortField, sortOrder]);

  // Initial load
  useEffect(() => {
    loadPositions();
  }, [loadPositions, refreshKey]);

  // Handle sort from table
  const handleSort = (field: SortField, order: SortOrder) => {
    setSortField(field);
    setSortOrder(order);
  };

  // Refresh handler
  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  // Export to Excel handler
  const handleExportExcel = async () => {
    try {
      setExportingExcel(true);

      const response = await fetch("/api/export/excel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sortBy: sortField,
          sortOrder: sortOrder,
        }),
      });

      if (!response.ok) {
        throw new Error("Error al generar Excel");
      }

      // Descargar archivo
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `integral-consolidacion-${new Date().toISOString().split("T")[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Error exporting Excel:", error);
      alert("Error al exportar a Excel. Por favor intenta de nuevo.");
    } finally {
      setExportingExcel(false);
    }
  };

  // Export to PDF handler
  const handleExportPdf = async () => {
    try {
      setExportingPdf(true);

      const response = await fetch("/api/export/pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sortBy: sortField,
          sortOrder: sortOrder,
        }),
      });

      if (!response.ok) {
        throw new Error("Error al generar PDF");
      }

      // Descargar archivo
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `integral-consolidacion-${new Date().toISOString().split("T")[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Error exporting PDF:", error);
      alert("Error al exportar a PDF. Por favor intenta de nuevo.");
    } finally {
      setExportingPdf(false);
    }
  };

  // Get unique currencies and markets for filters
  const uniqueCurrencies = positions.length > 0
    ? Array.from(new Set(positions.map((p) => p.currency))).sort()
    : [];

  const uniqueMarkets = positions.length > 0
    ? Array.from(
        new Set(
          positions
            .map((p) => p.market)
            .filter((m): m is string => m !== null)
        )
      ).sort()
    : [];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b sticky top-0 bg-background z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Consolidación de Posiciones</h1>
              <p className="text-sm text-muted-foreground">
                Vista consolidada de todas las posiciones activas
              </p>
            </div>
            <div className="flex items-center gap-2">
              {/* Export Excel Button */}
              <button
                onClick={handleExportExcel}
                disabled={exportingExcel || loading || positions.length === 0}
                className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {exportingExcel ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Generando...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    Exportar XLSX
                  </span>
                )}
              </button>

              {/* Export PDF Button */}
              <button
                onClick={handleExportPdf}
                disabled={exportingPdf || loading || positions.length === 0}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {exportingPdf ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Generando...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                      />
                    </svg>
                    Exportar PDF
                  </span>
                )}
              </button>

              {/* Refresh Button */}
              <button
                onClick={handleRefresh}
                disabled={loading}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Cargando...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    Actualizar
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <div className="space-y-6">
          {/* Summary Cards */}
          <section>
            {summary ? (
              <SummaryCards summary={summary} loading={loading} />
            ) : (
              <div className="h-32 bg-muted animate-pulse rounded-lg" />
            )}
          </section>

          {/* Filters */}
          <section>
            <div className="flex flex-col sm:flex-row gap-3 p-4 bg-card rounded-lg border">
              <div className="flex-1">
                <label htmlFor="search" className="text-sm font-medium block mb-1">
                  Buscar
                </label>
                <input
                  id="search"
                  type="text"
                  placeholder="Buscar por símbolo, mercado, ISIN..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-md bg-background"
                />
              </div>

              <div className="w-full sm:w-48">
                <label htmlFor="currency" className="text-sm font-medium block mb-1">
                  Moneda
                </label>
                <select
                  id="currency"
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-md bg-background"
                >
                  <option value="">Todas</option>
                  {uniqueCurrencies.map((curr) => (
                    <option key={curr} value={curr}>
                      {curr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:w-48">
                <label htmlFor="market" className="text-sm font-medium block mb-1">
                  Mercado
                </label>
                <select
                  id="market"
                  value={selectedMarket}
                  onChange={(e) => setSelectedMarket(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-md bg-background"
                >
                  <option value="">Todos</option>
                  {uniqueMarkets.map((market) => (
                    <option key={market} value={market}>
                      {market}
                    </option>
                  ))}
                </select>
              </div>

              {(searchQuery || selectedCurrency || selectedMarket) && (
                <div className="flex items-end">
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCurrency("");
                      setSelectedMarket("");
                    }}
                    className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground border rounded-md bg-background"
                  >
                    Limpiar
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Chart */}
          <section>
            <ConsolidationChart positions={filteredPositions} loading={loading} />
          </section>

          {/* Positions Table */}
          <section>
            <PositionsTable
              positions={filteredPositions}
              onSort={handleSort}
              loading={loading}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
