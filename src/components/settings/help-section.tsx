"use client";

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { HelpCircle, FileText, Building2, CheckCircle, Info } from 'lucide-react';

export function HelpSection() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5" />
            Cómo Preparar PDFs
          </CardTitle>
          <CardDescription>
            Guía para obtener mejores resultados en la importación
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-medium flex items-center gap-2 mb-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              Mejores Prácticas
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Descarga los PDFs directamente desde el portal de tu institución</li>
              <li>• Evita escanear documentos impresos - usa el PDF digital original</li>
              <li>• Verifica que el PDF contenga texto seleccionable (no imágenes escaneadas)</li>
              <li>• No edites ni modifiques el PDF antes de importarlo</li>
              <li>• Si el PDF tiene contraseña, desbloquéalo antes de importar</li>
            </ul>
          </div>

          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              <strong>Tip:</strong> Puedes importar múltiples PDFs al mismo tiempo.
              El sistema detectará automáticamente el tipo de documento y la institución.
            </AlertDescription>
          </Alert>

          <div>
            <h4 className="font-medium mb-2">Tipos de Documentos Soportados</h4>
            <div className="grid md:grid-cols-2 gap-3">
              <div className="border rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="h-4 w-4 text-blue-600" />
                  <span className="font-medium text-sm">PORTFOLIO</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Documentos con posiciones y tenencias actuales (holdings)
                </p>
              </div>
              <div className="border rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <FileText className="h-4 w-4 text-purple-600" />
                  <span className="font-medium text-sm">STATEMENT</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Extractos con movimientos históricos y transacciones
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Instituciones Soportadas
          </CardTitle>
          <CardDescription>
            Lista de brokers y bancos con parsers disponibles
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3">
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="font-medium">Vetacap / Gallo Home Broker</h4>
                  <p className="text-sm text-muted-foreground">Parser Key: <code className="text-xs bg-muted px-1 rounded">vetacap</code></p>
                </div>
                <Badge variant="secondary">Activo</Badge>
              </div>
              <div className="space-y-2 text-sm">
                <div>
                  <strong>Soporta:</strong>
                  <ul className="text-muted-foreground ml-4 mt-1">
                    <li>• Holdings (posiciones actuales)</li>
                    <li>• Transacciones (compra, venta, dividendos, cupones)</li>
                    <li>• Instrumentos: Acciones, Bonos, CEDEARs</li>
                  </ul>
                </div>
                <div>
                  <strong>Formato esperado:</strong>
                  <ul className="text-muted-foreground ml-4 mt-1">
                    <li>• PDFs nativos (no escaneados)</li>
                    <li>• Incluye metadata del broker en el PDF</li>
                    <li>• Tabla con columnas: Ticker, Nombre, Cantidad, Precio, Importe</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-4 opacity-60">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="font-medium">Parser Genérico</h4>
                  <p className="text-sm text-muted-foreground">Para instituciones no reconocidas</p>
                </div>
                <Badge variant="outline">Básico</Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                Si tu institución no está en la lista, el sistema intentará extraer datos con el parser genérico.
                La precisión puede ser menor. Contáctanos para agregar soporte específico.
              </div>
            </div>
          </div>

          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              <strong>¿Tu institución no está en la lista?</strong><br />
              Puedes solicitar soporte para nuevos brokers o bancos.
              El sistema es extensible y puede adaptarse a diferentes formatos.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preguntas Frecuentes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-medium mb-1">¿Los datos se guardan en la nube?</h4>
            <p className="text-sm text-muted-foreground">
              No. Todos los datos se almacenan localmente en tu navegador usando IndexedDB.
              Nada se envía a servidores externos. Usa el backup para respaldar tus datos.
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-1">¿Qué hacer si un PDF no se importa correctamente?</h4>
            <p className="text-sm text-muted-foreground">
              Verifica que el PDF sea nativo (no escaneado) y tenga texto seleccionable.
              Si el problema persiste, el parser de esa institución puede necesitar ajustes.
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-1">¿Se pueden editar transacciones manualmente?</h4>
            <p className="text-sm text-muted-foreground">
              Actualmente no hay editor manual, pero puedes reclasificar instrumentos en la página de Portfolio.
              Las reglas de clasificación se aplicarán a futuras importaciones.
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-1">¿Cómo migrar datos a otro dispositivo?</h4>
            <p className="text-sm text-muted-foreground">
              Usa la función de Export/Import en la sección de Backup.
              Descarga el JSON en el dispositivo original e impórtalo en el nuevo.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
