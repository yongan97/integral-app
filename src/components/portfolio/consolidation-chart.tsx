"use client";

import { useState } from "react";
import { PieChart, Pie, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ConsolidatedPosition } from "@/lib/domain";
import { formatCurrency } from "@/lib/domain";

interface ConsolidationChartProps {
  positions: ConsolidatedPosition[];
  loading?: boolean;
}

type ChartType = "pie" | "bar";
type GroupBy = "currency" | "market";

const COLORS = [
  "#3b82f6", // blue
  "#10b981", // green
  "#f59e0b", // amber
  "#ef4444", // red
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#f97316", // orange
];

export function ConsolidationChart({ positions, loading = false }: ConsolidationChartProps) {
  const [chartType, setChartType] = useState<ChartType>("pie");
  const [groupBy, setGroupBy] = useState<GroupBy>("currency");

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Distribución de Posiciones</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[400px] bg-muted animate-pulse rounded" />
        </CardContent>
      </Card>
    );
  }

  if (positions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Distribución de Posiciones</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[400px] flex items-center justify-center text-muted-foreground">
            <p>No hay datos para mostrar</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Preparar datos agrupados
  const groupedData = new Map<string, { count: number; totalValue: number | null }>();

  for (const position of positions) {
    const key = groupBy === "currency" ? position.currency : (position.market || "UNKNOWN");

    if (!groupedData.has(key)) {
      groupedData.set(key, { count: 0, totalValue: 0 });
    }

    const entry = groupedData.get(key)!;
    entry.count++;

    if (position.totalValue !== null && entry.totalValue !== null) {
      entry.totalValue += position.totalValue;
    } else {
      entry.totalValue = null; // Invalidate if any position has no value
    }
  }

  // Convertir a array para charts
  const chartData = Array.from(groupedData.entries())
    .map(([name, data]) => ({
      name,
      count: data.count,
      value: data.totalValue,
    }))
    .sort((a, b) => b.count - a.count);

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-popover border rounded-lg shadow-lg p-3 text-sm">
          <p className="font-semibold">{data.name}</p>
          <p className="text-muted-foreground">
            {data.count} {data.count === 1 ? "instrumento" : "instrumentos"}
          </p>
          {data.value !== null && (
            <p className="font-mono text-primary">
              Valor: {formatCurrency(data.value, data.name)}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <CardTitle>Distribución de Posiciones</CardTitle>
          <div className="flex gap-2">
            {/* Group By Selector */}
            <div className="flex gap-1 p-1 bg-muted rounded-lg">
              <button
                onClick={() => setGroupBy("currency")}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  groupBy === "currency"
                    ? "bg-background shadow-sm"
                    : "hover:bg-background/50"
                }`}
              >
                Por Moneda
              </button>
              <button
                onClick={() => setGroupBy("market")}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  groupBy === "market"
                    ? "bg-background shadow-sm"
                    : "hover:bg-background/50"
                }`}
              >
                Por Mercado
              </button>
            </div>

            {/* Chart Type Selector */}
            <div className="flex gap-1 p-1 bg-muted rounded-lg">
              <button
                onClick={() => setChartType("pie")}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  chartType === "pie"
                    ? "bg-background shadow-sm"
                    : "hover:bg-background/50"
                }`}
              >
                Torta
              </button>
              <button
                onClick={() => setChartType("bar")}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  chartType === "bar"
                    ? "bg-background shadow-sm"
                    : "hover:bg-background/50"
                }`}
              >
                Barras
              </button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "pie" ? (
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, count }) => `${name} (${count})`}
                  outerRadius={120}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend />
              </PieChart>
            ) : (
              <BarChart data={chartData}>
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar dataKey="count" fill="#3b82f6" name="Instrumentos" />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Summary stats below chart */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t">
          {chartData.map((item, index) => (
            <div key={item.name} className="text-center">
              <div
                className="w-3 h-3 rounded-full mx-auto mb-2"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <p className="text-sm font-medium">{item.name}</p>
              <p className="text-xs text-muted-foreground">
                {item.count} {item.count === 1 ? "inst." : "insts."}
              </p>
              {item.value !== null && (
                <p className="text-xs font-mono mt-1">
                  {formatCurrency(item.value, item.name)}
                </p>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
