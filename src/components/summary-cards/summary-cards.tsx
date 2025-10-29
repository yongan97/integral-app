"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, PieChart, Activity } from "lucide-react";
import type { DashboardSummary } from "@/lib/types";

// Mock data - en producción viene de la API
const mockSummary: DashboardSummary = {
  totalAccounts: 3,
  totalTransactions: 145,
  totalPositions: 12,
  portfolioValue: 125450.75,
  totalGainLoss: 8234.5,
  totalGainLossPercent: 7.03,
  lastUpdate: new Date(),
};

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
  const summary = mockSummary; // TODO: Fetch from API

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatPercent = (value: number) => {
    return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <SummaryCard
        title="Valor del Portafolio"
        value={formatCurrency(summary.portfolioValue)}
        subtitle="Total en todas las cuentas"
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
        subtitle={`En ${summary.totalAccounts} cuentas`}
        icon={<PieChart className="h-4 w-4 text-muted-foreground" />}
      />

      <SummaryCard
        title="Transacciones"
        value={summary.totalTransactions}
        subtitle="Total registradas"
        icon={<Activity className="h-4 w-4 text-muted-foreground" />}
      />
    </div>
  );
}
