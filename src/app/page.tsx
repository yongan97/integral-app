import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gradient-to-b from-background to-muted/20">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-5xl font-bold tracking-tight">Integral</h1>
          <p className="text-xl text-muted-foreground">
            Sistema de gestión de portafolio de inversiones
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Next.js 16</CardTitle>
              <CardDescription>App Router + React 19</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Framework moderno con Server Components
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Drizzle ORM</CardTitle>
              <CardDescription>PostgreSQL + Type Safety</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                ORM tipado con Neon/Supabase
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Exports</CardTitle>
              <CardDescription>Excel + PDF</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Reportes profesionales listos para usar
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-2">
          <CardHeader>
            <CardTitle>¿Próximos pasos?</CardTitle>
            <CardDescription>Configura tu base de datos para comenzar</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ol className="list-decimal list-inside space-y-2 text-sm">
              <li>Configurar <code className="bg-muted px-1 py-0.5 rounded">DATABASE_URL</code> en <code className="bg-muted px-1 py-0.5 rounded">.env.local</code></li>
              <li>Ejecutar <code className="bg-muted px-1 py-0.5 rounded">npm run db:push</code> para crear las tablas</li>
              <li>Usar <code className="bg-muted px-1 py-0.5 rounded">npm run db:studio</code> para explorar la base de datos</li>
            </ol>
            <div className="flex gap-2 pt-2">
              <Button variant="default">Ver API Docs</Button>
              <Button variant="outline">Abrir README</Button>
            </div>
          </CardContent>
        </Card>

        <div className="text-center text-sm text-muted-foreground">
          <p>Stack: Next.js • TypeScript • Tailwind • shadcn/ui • Drizzle • PostgreSQL</p>
        </div>
      </div>
    </main>
  );
}
