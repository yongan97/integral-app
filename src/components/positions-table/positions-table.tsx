"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface NormalizedPosition {
  id: number;
  fileId: number;
  instrumentKey: string;
  symbol: string | null;
  market: string | null;
  isin: string | null;
  qty: string;
  price: string | null;
  currency: string;
  asOfDate: Date | null;
  sourceRowRef: string;
}

export function PositionsTable() {
  const [positions, setPositions] = useState<NormalizedPosition[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPositions() {
      try {
        const response = await fetch("/api/positions");
        if (!response.ok) {
          throw new Error("Failed to fetch positions");
        }
        const result = await response.json();
        if (result.success) {
          setPositions(result.data || []);
        }
      } catch (error) {
        console.error("Error fetching positions:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchPositions();
  }, []);

  const formatCurrency = (value: string | number | null, currency: string = "ARS") => {
    if (!value) return "-";
    const numValue = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(numValue);
  };

  const handleExport = () => {
    toast.info("Función de exportación próximamente");
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  // No mostrar nada si no hay posiciones
  if (positions.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Instrumentos Leídos con Claude Vision AI</CardTitle>
          <Button size="sm" variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 px-2 font-medium">Instrumento</th>
                <th className="text-left py-2 px-2 font-medium">Mercado</th>
                <th className="text-right py-2 px-2 font-medium">Cantidad</th>
                <th className="text-right py-2 px-2 font-medium">Precio</th>
                <th className="text-right py-2 px-2 font-medium">Monto Total</th>
                <th className="text-left py-2 px-2 font-medium">Moneda</th>
                <th className="text-left py-2 px-2 font-medium">ISIN</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((position) => {
                const qty = parseFloat(position.qty) || 0;
                const price = parseFloat(position.price || "0") || 0;
                const totalAmount = qty * price;

                return (
                  <tr key={position.id} className="border-b hover:bg-muted/50 transition-colors">
                    <td className="py-2 px-2">
                      <div>
                        <div className="font-medium">{position.symbol || position.instrumentKey}</div>
                        <div className="text-xs text-muted-foreground">
                          {position.instrumentKey}
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-sm">
                      {position.market || "-"}
                    </td>
                    <td className="text-right py-2 px-2">{qty.toLocaleString()}</td>
                    <td className="text-right py-2 px-2">
                      {position.price ? formatCurrency(position.price, position.currency) : "-"}
                    </td>
                    <td className="text-right py-2 px-2 font-semibold">
                      {totalAmount > 0 ? formatCurrency(totalAmount, position.currency) : "-"}
                    </td>
                    <td className="py-2 px-2 text-sm font-medium">
                      {position.currency}
                    </td>
                    <td className="py-2 px-2 text-xs text-muted-foreground">
                      {position.isin || "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
