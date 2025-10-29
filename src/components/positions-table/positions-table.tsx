"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import type { Position } from "@/lib/types";

// Mock data
const mockPositions: Position[] = [
  {
    ticker: "GGAL",
    quantity: 150,
    averagePrice: 285.5,
    currentPrice: 320.0,
    totalCost: 42825,
    currentValue: 48000,
    gainLoss: 5175,
    gainLossPercent: 12.08,
    accountId: "1",
    accountName: "Galicia",
  },
  {
    ticker: "YPF",
    quantity: 80,
    averagePrice: 12500,
    currentPrice: 13200,
    totalCost: 1000000,
    currentValue: 1056000,
    gainLoss: 56000,
    gainLossPercent: 5.6,
    accountId: "2",
    accountName: "Santander",
  },
  {
    ticker: "PAMP",
    quantity: 200,
    averagePrice: 550.0,
    currentPrice: 480.0,
    totalCost: 110000,
    currentValue: 96000,
    gainLoss: -14000,
    gainLossPercent: -12.73,
    accountId: "1",
    accountName: "Galicia",
  },
];

export function PositionsTable() {
  const positions = mockPositions; // TODO: Fetch from API

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatPercent = (value: number) => {
    const sign = value > 0 ? "+" : "";
    return `${sign}${value.toFixed(2)}%`;
  };

  const handleExport = () => {
    // TODO: Implementar exportación
    console.log("Exporting positions...");
  };

  if (positions.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center text-muted-foreground">
            <p>No hay posiciones para mostrar</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Posiciones por Activo</CardTitle>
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
                <th className="text-left py-2 px-2 font-medium">Ticker</th>
                <th className="text-right py-2 px-2 font-medium">Cantidad</th>
                <th className="text-right py-2 px-2 font-medium">Precio Prom.</th>
                <th className="text-right py-2 px-2 font-medium">Precio Act.</th>
                <th className="text-right py-2 px-2 font-medium">Valor</th>
                <th className="text-right py-2 px-2 font-medium">Gan/Pér</th>
                <th className="text-right py-2 px-2 font-medium">%</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((position, index) => (
                <tr key={index} className="border-b hover:bg-muted/50 transition-colors">
                  <td className="py-2 px-2">
                    <div>
                      <div className="font-medium">{position.ticker}</div>
                      <div className="text-xs text-muted-foreground">
                        {position.accountName}
                      </div>
                    </div>
                  </td>
                  <td className="text-right py-2 px-2">{position.quantity}</td>
                  <td className="text-right py-2 px-2">
                    {formatCurrency(position.averagePrice)}
                  </td>
                  <td className="text-right py-2 px-2">
                    {position.currentPrice ? formatCurrency(position.currentPrice) : "-"}
                  </td>
                  <td className="text-right py-2 px-2 font-medium">
                    {formatCurrency(position.currentValue)}
                  </td>
                  <td
                    className={`text-right py-2 px-2 font-medium ${
                      position.gainLoss >= 0 ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {formatCurrency(position.gainLoss)}
                  </td>
                  <td
                    className={`text-right py-2 px-2 font-medium ${
                      position.gainLossPercent >= 0 ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {formatPercent(position.gainLossPercent)}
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
