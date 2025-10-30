"use client";

import { useEffect, useState } from "react";
import { SummaryCards } from "./summary-cards";

interface Summary {
  totalFiles: number;
  totalPositions: number;
  totalInstruments: number;
  portfolioValue: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  lastUpdate: Date;
}

export function SummarySection() {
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

  // No mostrar nada si está cargando o no hay archivos procesados
  if (loading || !summary || summary.totalFiles === 0) {
    return null;
  }

  return (
    <section>
      <h2 className="text-lg font-semibold mb-3">Resumen</h2>
      <SummaryCards />
    </section>
  );
}
