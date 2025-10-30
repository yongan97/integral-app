"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ConsolidationSummary } from "@/lib/domain";
import { formatCurrency } from "@/lib/domain";

interface SummaryCardsProps {
  summary: ConsolidationSummary;
  loading?: boolean;
}

export function SummaryCards({ summary, loading = false }: SummaryCardsProps) {
  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                <div className="h-4 w-24 bg-muted animate-pulse rounded" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-8 w-16 bg-muted animate-pulse rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Archivos Activos */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Archivos Activos</CardTitle>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            className="h-4 w-4 text-muted-foreground"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{summary.activeFilesCount}</div>
          <p className="text-xs text-muted-foreground">
            {summary.positionsByInstrument} posiciones totales
          </p>
        </CardContent>
      </Card>

      {/* Instrumentos Únicos */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Instrumentos</CardTitle>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            className="h-4 w-4 text-muted-foreground"
          >
            <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
          </svg>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{summary.totalInstrumentsCount}</div>
          <p className="text-xs text-muted-foreground">
            En {summary.byCurrency.length} {summary.byCurrency.length === 1 ? "moneda" : "monedas"}
          </p>
        </CardContent>
      </Card>

      {/* Valor Estimado Total */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Valor Estimado</CardTitle>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            className="h-4 w-4 text-muted-foreground"
          >
            <line x1="12" y1="1" x2="12" y2="23" />
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
        </CardHeader>
        <CardContent>
          {summary.totalEstimatedValue !== null ? (
            <>
              <div className="text-2xl font-bold">
                {/* Mostrar primer moneda como referencia */}
                {summary.byCurrency[0]?.currency || "N/A"}
              </div>
              <p className="text-xs text-muted-foreground">Ver detalle por moneda abajo</p>
            </>
          ) : (
            <>
              <div className="text-2xl font-bold text-muted-foreground">-</div>
              <p className="text-xs text-muted-foreground">
                No todos los instrumentos tienen precio
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {/* Monedas */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Por Moneda</CardTitle>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            className="h-4 w-4 text-muted-foreground"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
            <path d="M2 12h20" />
          </svg>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {summary.byCurrency.slice(0, 3).map((curr) => (
              <div key={curr.currency} className="flex justify-between text-sm">
                <span className="font-medium">{curr.currency}</span>
                <span className="text-muted-foreground">
                  {curr.instrumentsCount} inst.
                  {curr.totalValue !== null &&
                    ` - ${formatCurrency(curr.totalValue, curr.currency)}`}
                </span>
              </div>
            ))}
            {summary.byCurrency.length > 3 && (
              <p className="text-xs text-muted-foreground pt-1">
                +{summary.byCurrency.length - 3} más
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
