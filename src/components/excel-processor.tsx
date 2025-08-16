"use client";

import { useState } from 'react';
import {
  FileSpreadsheet,
  UploadCloud,
  Loader2,
  Download,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { processExcelFile, ProcessExcelInput } from '@/ai/flows/excel-processing';
import { cn } from '@/lib/utils';

export default function ExcelProcessor() {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);
  const [resultDataUri, setResultDataUri] = useState<string | null>(null);
  const { toast } = useToast();

  const handleFileValidation = (fileList: FileList | File[]) => {
     const selectedFile = fileList[0];
     if (
        selectedFile &&
        (selectedFile.type === 'application/vnd.ms-excel' ||
        selectedFile.type ===
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      ) {
        setFile(selectedFile);
        setResultDataUri(null);
      } else {
        toast({
          variant: 'destructive',
          title: 'Tipo de archivo no válido',
          description: 'Por favor, sube un archivo de Excel válido (.xls, .xlsx).',
        });
      }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileValidation(e.target.files);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileValidation(e.dataTransfer.files);
    }
  };

  const handleDrag = (e: React.DragEvent<HTMLLabelElement>, active: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    if (active) {
        setIsDragActive(true);
    } else {
        setIsDragActive(false);
    }
  };

  const handleProcessFile = async () => {
    if (!file) {
      toast({
        variant: 'destructive',
        title: 'Ningún archivo seleccionado',
        description: 'Por favor, selecciona un archivo de Excel para procesar.',
      });
      return;
    }

    setIsLoading(true);
    setResultDataUri(null);

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      try {
        const fileDataUri = reader.result as string;
        const input: ProcessExcelInput = { excelFile: fileDataUri };
        const result = await processExcelFile(input);
        setResultDataUri(result.folderDataUri);
        toast({
          title: 'Procesamiento completo',
          description: 'Tus archivos están listos para descargar.',
        });
      } catch (error) {
        console.error(error);
        toast({
          variant: 'destructive',
          title: 'El procesamiento falló',
          description:
            error instanceof Error ? error.message : 'Ocurrió un error desconocido.',
        });
      } finally {
        setIsLoading(false);
      }
    };
    reader.onerror = error => {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Error al leer el archivo',
        description: 'No se pudo leer el archivo seleccionado.',
      });
      setIsLoading(false);
    };
  };

  const removeFile = () => {
    setFile(null);
    setResultDataUri(null);
  };

  return (
    <Card className="w-full max-w-2xl shadow-2xl bg-card text-card-foreground">
      <CardHeader className="text-center p-8">
        <div className="mx-auto bg-primary/10 p-4 rounded-full w-fit">
          <FileSpreadsheet className="w-10 h-10 text-primary" />
        </div>
        <CardTitle className="text-3xl font-bold mt-4">Separador Insumos_Backdata</CardTitle>
        <CardDescription className="text-lg text-muted-foreground">
          Sube un archivo de Excel para dividirlo en múltiples archivos por mes y año.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-8 py-6">
        {file ? (
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
            <div className="flex items-center gap-3 overflow-hidden">
              <FileSpreadsheet className="h-8 w-8 text-primary shrink-0" />
              <span className="font-medium truncate">{file.name}</span>
            </div>
            <Button variant="ghost" size="icon" onClick={removeFile} className="shrink-0">
              <X className="h-5 w-5" />
            </Button>
          </div>
        ) : (
            <label 
                htmlFor="file-upload" 
                className={cn(
                    "flex flex-col items-center justify-center w-full p-10 border-2 border-dashed rounded-lg cursor-pointer hover:bg-primary/5 transition-colors",
                    isDragActive && 'bg-primary/10 border-primary'
                )}
                onDrop={handleDrop}
                onDragOver={(e) => handleDrag(e, true)}
                onDragEnter={(e) => handleDrag(e, true)}
                onDragLeave={(e) => handleDrag(e, false)}
            >
                <input 
                    id="file-upload" 
                    type="file" 
                    className="hidden" 
                    onChange={handleFileSelect}
                    accept=".xlsx, .xls"
                />
                <UploadCloud className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="mb-2 text-sm text-center text-muted-foreground">
                    <span className="font-semibold text-primary">Haz clic para subir</span> o arrastra y suelta
                </p>
                <p className="text-xs text-muted-foreground">Archivos de Excel (.xlsx, .xls)</p>
            </label>
        )}
      </CardContent>
      <CardFooter className="flex justify-center p-8">
        {!resultDataUri ? (
          <Button
            onClick={handleProcessFile}
            disabled={!file || isLoading}
            size="lg"
            className="w-full max-w-xs text-lg py-6"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                Procesando...
              </>
            ) : (
              'Procesar archivo'
            )}
          </Button>
        ) : (
          <Button
            asChild
            size="lg"
            className="w-full max-w-xs text-lg py-6 bg-green-500 text-white hover:bg-green-600"
          >
            <a href={resultDataUri} download="Insumos_backdata.zip">
              <Download className="mr-2 h-6 w-6" />
              Descargar archivos
            </a>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
