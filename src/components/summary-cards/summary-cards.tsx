"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, PieChart, FileText, Loader2 } from "lucide-react";

interface Summary {
  totalFiles: number;
  totalPositions: number;
  totalInstruments: number;
  portfolioValue: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  lastUpdate: Date;
}

interface SummaryCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: "up" | "down" | "neutral";
}

function SummaryCard({ title, value, subtitle, icon, trend }: SummaryCardProps) {
  const trendColor = trend === "up" ? "text-green-600" : trend === "down" ? "text-red-600" : "";

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${trendColor}`}>{value}</div>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}

export function SummaryCards() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSummary() {
      try {
        const response = await fetch("/api/summary");
        const result = await response.json();
        if (result.success) {
          setSummary(result.data);
        }
      } catch (error) {
        console.error("Error fetching summary:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchSummary();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatPercent = (value: number) => {
    return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="flex items-center justify-center h-32">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Si no hay archivos procesados, no mostrar nada
  if (!summary || summary.totalFiles === 0) {
    return null;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <SummaryCard
        title="Valor del Portafolio"
        value={formatCurrency(summary.portfolioValue)}
        subtitle="Total en USD"
        icon={<Wallet className="h-4 w-4 text-muted-foreground" />}
      />

      <SummaryCard
        title="Ganancia/Pérdida"
        value={formatCurrency(summary.totalGainLoss)}
        subtitle={formatPercent(summary.totalGainLossPercent)}
        icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />}
        trend={summary.totalGainLoss > 0 ? "up" : "down"}
      />

      <SummaryCard
        title="Posiciones Activas"
        value={summary.totalPositions}
        subtitle={`En ${summary.totalInstruments} instrumentos`}
        icon={<PieChart className="h-4 w-4 text-muted-foreground" />}
      />

      <SummaryCard
        title="Archivos Procesados"
        value={summary.totalFiles}
        subtitle="Con AI Vision"
        icon={<FileText className="h-4 w-4 text-muted-foreground" />}
      />
    </div>
  );
}
