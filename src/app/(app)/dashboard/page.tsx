import { DropZone } from "@/components/dropzone/drop-zone";
import { FilesList } from "@/components/files-list/files-list";
import { SummarySection } from "@/components/summary-cards/summary-section";
import { PositionsTable } from "@/components/positions-table/positions-table";
import { ConsolidationChart } from "@/components/consolidation-chart/consolidation-chart";

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Integral</h1>
              <p className="text-sm text-muted-foreground">Dashboard</p>
            </div>
            <div className="flex items-center gap-2">
              {/* Aquí irían acciones globales (exportar, configuración, etc.) */}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <div className="space-y-6">
          {/* Upload Section */}
          <section>
            <h2 className="text-lg font-semibold mb-3">Importar Archivos</h2>
            <DropZone />
          </section>

          {/* Files List */}
          <section>
            <h2 className="text-lg font-semibold mb-3">Archivos Procesados</h2>
            <FilesList />
          </section>

          {/* Summary Cards - Solo se muestra si hay archivos procesados */}
          <SummarySection />

          {/* Resumen con Gráfico centrado */}
          <section className="flex flex-col items-center">
            <ConsolidationChart />
          </section>

          {/* Tabla de instrumentos debajo */}
          <section>
            <PositionsTable />
          </section>
        </div>
      </main>
    </div>
  );
}
