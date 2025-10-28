import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, BarChart3, FileText, TrendingUp } from "lucide-react";

export default function Home() {
  return (
    <div className="container mx-auto px-4 py-16">
      {/* Hero Section */}
      <section className="flex flex-col items-center text-center space-y-8 py-20">
        <div className="space-y-4 max-w-3xl">
          <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-accent to-cyan-accent bg-clip-text text-transparent">
            Gestión Integral de Portfolios
          </h1>
          <p className="text-xl text-muted-foreground">
            Plataforma completa para análisis, seguimiento y optimización de tus inversiones financieras
          </p>
        </div>

        <div className="flex gap-4">
          <Link href="/portfolio">
            <Button size="lg" className="gap-2">
              Ver Portfolio
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/ingesta">
            <Button size="lg" variant="outline">
              Cargar Datos
            </Button>
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section className="grid md:grid-cols-3 gap-6 py-16">
        <Card>
          <CardHeader>
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <BarChart3 className="h-6 w-6 text-primary" />
            </div>
            <CardTitle>Análisis en Tiempo Real</CardTitle>
            <CardDescription>
              Visualiza métricas clave de rendimiento, exposición y riesgo de tu portfolio
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Retornos por activo y totales</li>
              <li>• Exposición por sector/país</li>
              <li>• Gráficos interactivos</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="h-12 w-12 rounded-lg bg-secondary/10 flex items-center justify-center mb-4">
              <FileText className="h-6 w-6 text-secondary" />
            </div>
            <CardTitle>Ingesta Automática</CardTitle>
            <CardDescription>
              Carga extractos en PDF y procesa automáticamente con OCR y parsing inteligente
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Soporte para múltiples formatos</li>
              <li>• Extracción de transacciones</li>
              <li>• Detección de brokers</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center mb-4">
              <TrendingUp className="h-6 w-6 text-accent" />
            </div>
            <CardTitle>Histórico Completo</CardTitle>
            <CardDescription>
              Revisa todas tus transacciones, valorizaciones y evolución temporal
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Línea de tiempo detallada</li>
              <li>• Filtros avanzados</li>
              <li>• Exportación de datos</li>
            </ul>
          </CardContent>
        </Card>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-secondary/5">
          <CardHeader className="text-center space-y-4">
            <CardTitle className="text-3xl">
              Comienza a gestionar tu portfolio hoy
            </CardTitle>
            <CardDescription className="text-base">
              Toda tu información financiera en un solo lugar, con análisis profesional
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Link href="/portfolio">
              <Button size="lg" className="gap-2">
                Ir al Portfolio
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
