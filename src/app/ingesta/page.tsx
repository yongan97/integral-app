"use client";

import React, { useState } from 'react';

export const dynamic = 'force-dynamic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PdfDropzone } from '@/components/ingestion/pdf-dropzone';
import { FileText, Upload, CheckCircle, AlertCircle, Info, TrendingUp, XCircle } from 'lucide-react';
import { ingestionPipeline, type IngestionProgress, type IngestionResult } from '@/lib/ingestion/pipeline';
import { useToast } from '@/hooks/use-toast';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB per file
const MAX_TOTAL_SIZE = 200 * 1024 * 1024; // 200MB total

export default function IngestionPage() {
  const { toast } = useToast();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<IngestionProgress | null>(null);
  const [result, setResult] = useState<IngestionResult | null>(null);
  const [activeTab, setActiveTab] = useState<string>("upload");
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const handleStartProcessing = async () => {
    if (selectedFiles.length === 0) return;

    // Validate file sizes
    const totalSize = selectedFiles.reduce((sum, file) => sum + file.size, 0);
    const oversizedFiles = selectedFiles.filter(f => f.size > MAX_FILE_SIZE);

    if (oversizedFiles.length > 0) {
      toast({
        title: "Archivos muy grandes",
        description: `${oversizedFiles.length} archivo(s) superan el límite de 50MB. Por favor, selecciona archivos más pequeños.`,
        variant: "destructive",
      });
      return;
    }

    if (totalSize > MAX_TOTAL_SIZE) {
      toast({
        title: "Advertencia: Volumen grande",
        description: `El tamaño total (${(totalSize / 1024 / 1024).toFixed(1)}MB) supera los 200MB. El procesamiento puede ser lento.`,
      });
    }

    setIsProcessing(true);
    setResult(null);
    setActiveTab("progress");

    // Create abort controller for cancellation
    const controller = new AbortController();
    setAbortController(controller);

    try {
      const ingestionResult = await ingestionPipeline.processFiles(selectedFiles, {
        onProgress: (progressData) => {
          setProgress(progressData);
        },
        validateData: true,
        skipDuplicates: true,
        signal: controller.signal,
      });

      setResult(ingestionResult);
      setActiveTab("results");

      toast({
        title: "Procesamiento completado",
        description: `${ingestionResult.successfulFiles} de ${ingestionResult.totalFiles} archivos procesados exitosamente.`,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        toast({
          title: "Procesamiento cancelado",
          description: "El usuario canceló el procesamiento de archivos.",
        });
      } else {
        console.error('Ingestion failed:', error);
        toast({
          title: "Error en el procesamiento",
          description: error instanceof Error ? error.message : "Error desconocido al procesar los archivos.",
          variant: "destructive",
        });
      }
    } finally {
      setIsProcessing(false);
      setProgress(null);
      setAbortController(null);
    }
  };

  const handleCancelProcessing = () => {
    if (abortController) {
      abortController.abort();
      toast({
        title: "Cancelando...",
        description: "Se está cancelando el procesamiento.",
      });
    }
  };

  const handleReset = () => {
    setSelectedFiles([]);
    setResult(null);
    setProgress(null);
    setActiveTab("upload");
  };

  const getProgressMessage = () => {
    if (!progress) return "Preparando...";
    
    const { currentFile, currentStep, processedFiles, totalFiles } = progress;
    
    const stepMessages = {
      extracting: "Extrayendo texto",
      parsing: "Analizando contenido", 
      saving: "Guardando datos",
    };

    if (currentFile) {
      return `${stepMessages[currentStep]}: ${currentFile} (${processedFiles + 1}/${totalFiles})`;
    }
    
    return `${stepMessages[currentStep]}...`;
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Ingesta de Documentos</h1>
          <p className="text-muted-foreground">
            Sube tus documentos PDF de portfolio y extractos para procesar automáticamente
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="upload" className="gap-2">
              <Upload className="h-4 w-4" />
              Seleccionar Archivos
            </TabsTrigger>
            <TabsTrigger value="progress" disabled={!isProcessing && !progress} className="gap-2">
              <TrendingUp className="h-4 w-4" />
              Progreso
            </TabsTrigger>
            <TabsTrigger value="results" disabled={!result} className="gap-2">
              <CheckCircle className="h-4 w-4" />
              Resultados
            </TabsTrigger>
          </TabsList>

          {/* Upload Tab */}
          <TabsContent value="upload" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Seleccionar Documentos PDF
                </CardTitle>
                <CardDescription>
                  Arrastra y suelta o selecciona los documentos PDF que deseas procesar.
                  Se admiten portfolios y extractos de transacciones.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PdfDropzone
                  onFilesChange={setSelectedFiles}
                  acceptMultiple={true}
                  maxFiles={20}
                  maxFileSize={50 * 1024 * 1024}
                  disabled={isProcessing}
                />
              </CardContent>
            </Card>

            {selectedFiles.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Archivos Seleccionados</CardTitle>
                  <CardDescription>
                    {selectedFiles.length} archivo{selectedFiles.length !== 1 ? 's' : ''} listo{selectedFiles.length !== 1 ? 's' : ''} para procesar
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4 items-center">
                    <Button
                      onClick={handleStartProcessing}
                      disabled={isProcessing || selectedFiles.length === 0}
                      size="lg"
                      className="gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      Procesar Documentos
                    </Button>
                    
                    {isProcessing && (
                      <Badge variant="secondary" className="gap-2">
                        <div className="animate-spin h-3 w-3 border border-current border-t-transparent rounded-full" />
                        Procesando...
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Info Cards */}
            <div className="grid md:grid-cols-2 gap-4">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Tipos soportados:</strong><br />
                  • Portfolios (posiciones/holdings)<br />
                  • Extractos de transacciones<br />
                  • Documentos de bancos e instituciones
                </AlertDescription>
              </Alert>

              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Procesamiento automático:</strong><br />
                  • Detección de institución<br />
                  • Normalización de datos<br />
                  • Eliminación de duplicados
                </AlertDescription>
              </Alert>
            </div>
          </TabsContent>

          {/* Progress Tab */}
          <TabsContent value="progress" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Procesando Documentos</CardTitle>
                <CardDescription>
                  {getProgressMessage()}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {progress && (
                  <>
                    <Progress value={progress.progress} className="w-full" />
                    <div className="text-sm text-muted-foreground text-center">
                      {Math.round(progress.progress)}% completado
                    </div>
                    {isProcessing && (
                      <div className="flex justify-center mt-4">
                        <Button
                          onClick={handleCancelProcessing}
                          variant="outline"
                          className="gap-2"
                        >
                          <XCircle className="h-4 w-4" />
                          Cancelar Procesamiento
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Results Tab */}
          <TabsContent value="results" className="space-y-6">
            {result && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-2xl font-bold text-green-600">
                        {result.successfulFiles}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Archivos procesados
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-2xl font-bold text-blue-600">
                        {result.totalHoldings}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Holdings importados
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-2xl font-bold text-purple-600">
                        {result.totalTransactions}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Transacciones
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-2xl font-bold text-cyan-600">
                        {result.totalCashflows}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Cashflows
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-2xl font-bold text-orange-600">
                        {result.institutions.length}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Instituciones
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {result.institutions.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Instituciones Detectadas</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {result.institutions.map((institution, index) => (
                          <Badge key={index} variant="secondary">
                            {institution}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {result.warnings.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-yellow-600">
                        <AlertCircle className="h-5 w-5" />
                        Advertencias
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {result.warnings.slice(0, 10).map((warning, index) => (
                          <div key={index} className="text-sm text-muted-foreground">
                            • {warning}
                          </div>
                        ))}
                        {result.warnings.length > 10 && (
                          <div className="text-sm text-muted-foreground font-medium">
                            ... y {result.warnings.length - 10} más
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {result.errors.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-red-600">
                        <AlertCircle className="h-5 w-5" />
                        Errores ({result.errors.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {result.errors.map((error, index) => (
                          <div key={index} className="text-sm">
                            <span className="font-medium">{error.file}:</span>{" "}
                            <span className="text-red-600">{error.error}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="flex gap-4">
                  <Button onClick={handleReset} variant="outline">
                    Procesar Más Documentos
                  </Button>
                  <Button asChild>
                    <a href="/portfolio">Ver Portfolio</a>
                  </Button>
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
