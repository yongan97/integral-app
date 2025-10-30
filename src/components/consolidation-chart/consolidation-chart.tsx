"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { Loader2 } from "lucide-react";

interface ConsolidatedPosition {
  instrumentKey: string;
  symbol: string;
  totalQty: number;
  totalValue: number;
  percentage: number;
  category?: string;
}

// Colores por categoría
const CATEGORY_COLORS: Record<string, string> = {
  "Acciones": "#3b82f6", // Azul para acciones
  "CEDEARs": "#8b5cf6",  // Violeta para CEDEARs
  "Fondos": "#10b981",   // Verde para fondos
  "Cuenta Corriente": "#f59e0b", // Naranja para efectivo
  "Bonos": "#06b6d4",    // Cyan para bonos
  "Otro": "#6b7280",     // Gris para otros
};

// Función para obtener color según categoría
const getColorByCategory = (category?: string): string => {
  return CATEGORY_COLORS[category || "Otro"] || CATEGORY_COLORS["Otro"];
};

export function ConsolidationChart() {
  const [data, setData] = useState<ConsolidatedPosition[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch("/api/positions/consolidated");
        if (!response.ok) {
          throw new Error("Failed to fetch consolidated positions");
        }
        const result = await response.json();
        if (result.success) {
          // Ordenar de mayor a menor por totalValue
          const sortedData = (result.data || []).sort(
            (a: ConsolidatedPosition, b: ConsolidatedPosition) => b.totalValue - a.totalValue
          );
          setData(sortedData);
        }
      } catch (error) {
        console.error("Error fetching consolidated positions:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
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

  // No mostrar nada si no hay datos
  if (data.length === 0) {
    return null;
  }

  return (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <CardTitle className="text-base text-center">Composición del Portafolio</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              startAngle={90}
              endAngle={450}
              labelLine={true}
              label={(entry: any) => `${entry.symbol} (${(entry.percentage || 0).toFixed(1)}%)`}
              outerRadius={100}
              fill="#8884d8"
              dataKey="totalValue"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getColorByCategory(entry.category)} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string, props: any) => {
                const percentage = props.payload.percentage || 0;
                return [
                  `${formatCurrency(value)} (${percentage.toFixed(1)}%)`,
                  "Monto"
                ];
              }}
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              formatter={(value, entry: any) => {
                const item = data.find((d) => d.symbol === value);
                const pct = (item?.percentage || 0).toFixed(1);
                const amount = formatCurrency(item?.totalValue || 0);
                return `${value}: ${amount} (${pct}%)`;
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="mt-6 space-y-3">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Detalle por Instrumento
          </div>
          {data.map((item, index) => (
            <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-3">
                <div
                  className="w-4 h-4 rounded-full flex-shrink-0"
                  style={{ backgroundColor: getColorByCategory(item.category) }}
                />
                <div>
                  <div className="font-semibold text-sm">{item.symbol}</div>
                  <div className="text-xs text-muted-foreground">
                    {item.category && (
                      <span className="inline-block mr-2 px-2 py-0.5 rounded-full text-xs font-medium"
                            style={{
                              backgroundColor: `${getColorByCategory(item.category)}20`,
                              color: getColorByCategory(item.category)
                            }}>
                        {item.category}
                      </span>
                    )}
                    {item.totalQty.toLocaleString()} unidades @ {formatCurrency(item.avgPrice || 0)} promedio
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 text-right">
                <div>
                  <div className="font-bold text-sm">{formatCurrency(item.totalValue)}</div>
                  <div className="text-xs text-muted-foreground">
                    {(item.percentage || 0).toFixed(2)}% del total
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
