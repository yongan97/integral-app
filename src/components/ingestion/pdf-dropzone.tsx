"use client";

import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Upload, FileText, X, FolderOpen, AlertCircle } from 'lucide-react';
import { PdfExtractor } from '@/lib/pdf/extract';

interface PdfFile {
  file: File;
  id: string;
  name: string;
  size: number;
  status: 'pending' | 'valid' | 'invalid' | 'processing';
  error?: string;
}

interface PdfDropzoneProps {
  onFilesChange: (files: File[]) => void;
  acceptMultiple?: boolean;
  maxFiles?: number;
  maxFileSize?: number; // in bytes
  disabled?: boolean;
  className?: string;
}

export function PdfDropzone({
  onFilesChange,
  acceptMultiple = true,
  maxFiles = 50,
  maxFileSize = 50 * 1024 * 1024, // 50MB
  disabled = false,
  className = "",
}: PdfDropzoneProps) {
  const [pdfFiles, setPdfFiles] = useState<PdfFile[]>([]);
  const [isValidating, setIsValidating] = useState(false);

  const validatePdfFile = useCallback(async (file: File): Promise<{ valid: boolean; error?: string }> => {
    // Check file type
    if (!PdfExtractor.isValidPdf(file)) {
      return { valid: false, error: 'Not a valid PDF file' };
    }

    // Check file size
    if (file.size > maxFileSize) {
      return { 
        valid: false, 
        error: `File too large (${PdfExtractor.formatFileSize(file.size)}). Maximum size: ${PdfExtractor.formatFileSize(maxFileSize)}` 
      };
    }

    // Try to extract basic info to ensure it's a valid PDF
    try {
      // Just check if we can read the file as a PDF without full extraction
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      // Check PDF magic bytes
      const pdfHeader = new TextDecoder('ascii').decode(uint8Array.slice(0, 4));
      if (!pdfHeader.startsWith('%PDF')) {
        return { valid: false, error: 'Invalid PDF format' };
      }

      return { valid: true };
    } catch (error) {
      return { 
        valid: false, 
        error: `Failed to read PDF: ${error instanceof Error ? error.message : 'Unknown error'}` 
      };
    }
  }, [maxFileSize]);

  const processFiles = useCallback(async (newFiles: File[]) => {
    setIsValidating(true);

    const pdfFilePromises = newFiles.map(async (file): Promise<PdfFile> => {
      const pdfFile: PdfFile = {
        file,
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        status: 'processing',
      };

      const validation = await validatePdfFile(file);
      
      if (validation.valid) {
        pdfFile.status = 'valid';
      } else {
        pdfFile.status = 'invalid';
        pdfFile.error = validation.error;
      }

      return pdfFile;
    });

    const processedFiles = await Promise.all(pdfFilePromises);
    
    setPdfFiles(prev => {
      const combined = [...prev, ...processedFiles];
      
      // Remove duplicates based on name and size
      const unique = combined.filter((file, index, arr) => 
        arr.findIndex(f => f.name === file.name && f.size === file.size) === index
      );
      
      // Respect max files limit
      const limited = unique.slice(0, maxFiles);
      
      // Notify parent with valid files only
      const validFiles = limited
        .filter(pf => pf.status === 'valid')
        .map(pf => pf.file);
      onFilesChange(validFiles);
      
      return limited;
    });

    setIsValidating(false);
  }, [validatePdfFile, maxFiles, onFilesChange]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (disabled) return;
    processFiles(acceptedFiles);
  }, [processFiles, disabled]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    multiple: acceptMultiple,
    disabled,
    maxFiles: acceptMultiple ? maxFiles : 1,
  });

  const removeFile = useCallback((fileId: string) => {
    setPdfFiles(prev => {
      const filtered = prev.filter(f => f.id !== fileId);
      const validFiles = filtered
        .filter(pf => pf.status === 'valid')
        .map(pf => pf.file);
      onFilesChange(validFiles);
      return filtered;
    });
  }, [onFilesChange]);

  const clearAllFiles = useCallback(() => {
    setPdfFiles([]);
    onFilesChange([]);
  }, [onFilesChange]);

  // Handle folder selection
  const handleFolderSelect = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.pdf';
    // @ts-ignore - webkitdirectory is not in types but exists
    input.webkitdirectory = true;
    
    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files) {
        const files = Array.from(target.files).filter(file => 
          PdfExtractor.isValidPdf(file)
        );
        processFiles(files);
      }
    };
    
    input.click();
  }, [processFiles]);

  const validFilesCount = pdfFiles.filter(f => f.status === 'valid').length;
  const invalidFilesCount = pdfFiles.filter(f => f.status === 'invalid').length;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Dropzone */}
      <Card
        {...getRootProps()}
        className={`
          border-2 border-dashed transition-colors cursor-pointer
          ${isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'}
          ${disabled ? 'cursor-not-allowed opacity-50' : 'hover:border-primary/50'}
          p-8
        `}
      >
        <input {...getInputProps()} />
        <div className="text-center space-y-4">
          <Upload className={`mx-auto h-12 w-12 ${isDragActive ? 'text-primary' : 'text-muted-foreground'}`} />
          <div className="space-y-2">
            {isDragActive ? (
              <p className="text-lg font-medium text-primary">
                Suelta los archivos PDF aquí
              </p>
            ) : (
              <>
                <p className="text-lg font-medium">
                  Arrastra archivos PDF aquí o haz click para seleccionar
                </p>
                <p className="text-sm text-muted-foreground">
                  {acceptMultiple ? `Máximo ${maxFiles} archivos` : 'Un archivo'} • 
                  Tamaño máximo: {PdfExtractor.formatFileSize(maxFileSize)}
                </p>
              </>
            )}
          </div>
          
          {acceptMultiple && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFolderSelect();
                }}
                disabled={disabled}
                className="gap-2"
              >
                <FolderOpen className="h-4 w-4" />
                Seleccionar carpeta
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Loading state */}
      {isValidating && (
        <div className="text-center text-sm text-muted-foreground">
          Validando archivos PDF...
        </div>
      )}

      {/* File list */}
      {pdfFiles.length > 0 && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">
              {validFilesCount} archivos válidos
              {invalidFilesCount > 0 && `, ${invalidFilesCount} con errores`}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFiles}
              className="h-auto p-1 text-xs"
            >
              Limpiar todo
            </Button>
          </div>

          <div className="max-h-64 overflow-y-auto space-y-2">
            {pdfFiles.map((pdfFile) => (
              <div
                key={pdfFile.id}
                className={`
                  flex items-center gap-3 p-3 rounded-md border
                  ${pdfFile.status === 'valid' ? 'bg-green-50 border-green-200' :
                    pdfFile.status === 'invalid' ? 'bg-red-50 border-red-200' :
                    'bg-muted border-muted-foreground/20'
                  }
                `}
              >
                <div className="flex-shrink-0">
                  {pdfFile.status === 'processing' ? (
                    <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                  ) : pdfFile.status === 'valid' ? (
                    <FileText className="h-4 w-4 text-green-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-600" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {pdfFile.name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {PdfExtractor.formatFileSize(pdfFile.size)}
                    {pdfFile.error && (
                      <span className="text-red-600 ml-2">• {pdfFile.error}</span>
                    )}
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile(pdfFile.id)}
                  className="h-auto p-1 hover:bg-background/80"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}