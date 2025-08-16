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
          title: 'Invalid File Type',
          description: 'Please upload a valid Excel file (.xls, .xlsx).',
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
        title: 'No File Selected',
        description: 'Please select an Excel file to process.',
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
          title: 'Processing Complete',
          description: 'Your files are ready for download.',
        });
      } catch (error) {
        console.error(error);
        toast({
          variant: 'destructive',
          title: 'Processing Failed',
          description:
            error instanceof Error ? error.message : 'An unknown error occurred.',
        });
      } finally {
        setIsLoading(false);
      }
    };
    reader.onerror = error => {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'File Read Error',
        description: 'Could not read the selected file.',
      });
      setIsLoading(false);
    };
  };

  const removeFile = () => {
    setFile(null);
    setResultDataUri(null);
  };

  return (
    <Card className="w-full max-w-2xl shadow-2xl bg-card">
      <CardHeader className="text-center p-8">
        <div className="mx-auto bg-primary/10 p-4 rounded-full w-fit">
          <FileSpreadsheet className="w-10 h-10 text-primary" />
        </div>
        <CardTitle className="text-3xl font-bold mt-4">Excel Splitter Pro</CardTitle>
        <CardDescription className="text-lg text-muted-foreground">
          Upload an Excel file to split it into multiple files by month and year.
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
                    <span className="font-semibold text-primary">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-muted-foreground">Excel files (.xlsx, .xls)</p>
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
                Processing...
              </>
            ) : (
              'Process File'
            )}
          </Button>
        ) : (
          <Button
            asChild
            size="lg"
            className="w-full max-w-xs text-lg py-6 bg-accent text-accent-foreground hover:bg-accent/90"
          >
            <a href={resultDataUri} download="processed_files.zip">
              <Download className="mr-2 h-6 w-6" />
              Download Files
            </a>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
