"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { settingsManager } from '@/lib/settings/manager';
import { Database, Download, Upload, AlertTriangle, CheckCircle } from 'lucide-react';
import type { DataSnapshot } from '@/lib/settings/types';

export function DataBackup() {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await settingsManager.downloadSnapshot();
    } catch (error) {
      console.error('Export failed:', error);
      alert('Error al exportar datos. Verifica la consola para más detalles.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportStatus(null);

    try {
      const text = await file.text();
      const snapshot: DataSnapshot = JSON.parse(text);

      // Validate snapshot structure
      if (!snapshot.version || !snapshot.institutions) {
        throw new Error('Formato de snapshot inválido');
      }

      const merge = confirm(
        '¿Deseas fusionar con los datos existentes?\n\n' +
        'Sí = Mantener datos existentes y agregar nuevos\n' +
        'No = REEMPLAZAR TODOS los datos actuales'
      );

      await settingsManager.importSnapshot(snapshot, { merge });

      setImportStatus({
        type: 'success',
        message: `Importación exitosa: ${snapshot.stats.totalHoldings} holdings, ${snapshot.stats.totalTransactions} transacciones, ${snapshot.stats.totalInstitutions} instituciones`,
      });

      // Reload page after successful import
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      console.error('Import failed:', error);
      setImportStatus({
        type: 'error',
        message: `Error al importar: ${error instanceof Error ? error.message : 'Error desconocido'}`,
      });
    } finally {
      setIsImporting(false);
      // Reset file input
      event.target.value = '';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Backup y Migración
        </CardTitle>
        <CardDescription>
          Exporta o importa todos tus datos en formato JSON
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Importante:</strong> El archivo de backup contiene todos tus datos: holdings, transacciones, cashflows, instituciones y configuraciones.
            Guárdalo en un lugar seguro.
          </AlertDescription>
        </Alert>

        {importStatus && (
          <Alert variant={importStatus.type === 'error' ? 'destructive' : 'default'}>
            {importStatus.type === 'success' ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            <AlertDescription>{importStatus.message}</AlertDescription>
          </Alert>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h4 className="font-medium">Exportar Datos</h4>
            <p className="text-sm text-muted-foreground">
              Descarga un snapshot completo de tus datos en formato JSON
            </p>
            <Button
              onClick={handleExport}
              disabled={isExporting}
              className="w-full"
              variant="outline"
            >
              <Download className="h-4 w-4 mr-2" />
              {isExporting ? 'Exportando...' : 'Descargar Backup'}
            </Button>
          </div>

          <div className="space-y-2">
            <h4 className="font-medium">Importar Datos</h4>
            <p className="text-sm text-muted-foreground">
              Restaura o fusiona datos desde un archivo de backup
            </p>
            <Button
              onClick={() => document.getElementById('import-file')?.click()}
              disabled={isImporting}
              className="w-full"
              variant="outline"
            >
              <Upload className="h-4 w-4 mr-2" />
              {isImporting ? 'Importando...' : 'Cargar Backup'}
            </Button>
            <input
              id="import-file"
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImport}
            />
          </div>
        </div>

        <div className="border-t pt-4 mt-4">
          <h4 className="font-medium mb-2">Formato del Archivo</h4>
          <div className="text-sm text-muted-foreground space-y-1">
            <p>• El archivo incluye: Holdings, Transacciones, Cashflows, Instituciones, Reglas</p>
            <p>• Formato: JSON con estructura versionada</p>
            <p>• Compatible con versiones futuras de la aplicación</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
