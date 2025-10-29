import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart3, FileUp, PieChart, TrendingUp } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-24 md:py-32">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="space-y-4">
            <h1 className="text-6xl md:text-7xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Integral
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
              Sistema integral de gestión de portafolio de inversiones
            </p>
            <p className="text-base text-muted-foreground/80 max-w-xl mx-auto">
              Consolida, analiza y exporta tus posiciones de múltiples cuentas en un solo lugar
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link href="/dashboard">
              <Button size="lg" className="text-lg px-8">
                Ir a Integral
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="text-lg px-8">
              Ver Documentación
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center space-y-3">
                  <div className="p-3 bg-primary/10 rounded-full">
                    <FileUp className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold">Importación Automática</h3>
                  <p className="text-sm text-muted-foreground">
                    CSV, Excel y PDF de múltiples instituciones
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center space-y-3">
                  <div className="p-3 bg-primary/10 rounded-full">
                    <PieChart className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold">Consolidación</h3>
                  <p className="text-sm text-muted-foreground">
                    Vista unificada de todas tus posiciones
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center space-y-3">
                  <div className="p-3 bg-primary/10 rounded-full">
                    <BarChart3 className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold">Análisis en Tiempo Real</h3>
                  <p className="text-sm text-muted-foreground">
                    Ganancias, pérdidas y composición
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center space-y-3">
                  <div className="p-3 bg-primary/10 rounded-full">
                    <TrendingUp className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold">Exportación</h3>
                  <p className="text-sm text-muted-foreground">
                    Reportes profesionales en Excel y PDF
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 mt-16">
        <div className="text-center text-sm text-muted-foreground">
          <p>
            Stack: Next.js 16 • React 19 • TypeScript • Tailwind • Drizzle • PostgreSQL
          </p>
        </div>
      </footer>
    </main>
  );
}
