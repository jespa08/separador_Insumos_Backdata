'use server';
/**
 * @fileOverview Excel processing AI agent.
 *
 * - processExcelFile - A function that handles the excel file processing.
 * - ProcessExcelInput - The input type for the processExcelFile function.
 * - ProcessExcelOutput - The return type for the processExcelFile function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import * as XLSX from 'xlsx';
import * as JSZip from 'jszip';

const ProcessExcelInputSchema = z.object({
  excelFile: z
    .string()
    .describe(
      "An excel file as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ProcessExcelInput = z.infer<typeof ProcessExcelInputSchema>;

const ProcessExcelOutputSchema = z.object({
  folderDataUri: z.string().describe("A zip file containing excel files separated by month and year, as a data URI."),
});
export type ProcessExcelOutput = z.infer<typeof ProcessExcelOutputSchema>;

export async function processExcelFile(input: ProcessExcelInput): Promise<ProcessExcelOutput> {
  return processExcelFlow(input);
}

const processExcelFlow = ai.defineFlow(
  {
    name: 'processExcelFlow',
    inputSchema: ProcessExcelInputSchema,
    outputSchema: ProcessExcelOutputSchema,
  },
  async input => {
    const excelData = Buffer.from(input.excelFile.split(',')[1], 'base64');
    const workbook = XLSX.read(excelData, {type: 'buffer', cellDates: true});
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, {header: 1}) as any[][];

    // Get current date
    const currentDate = new Date();
    const day = String(currentDate.getDate()).padStart(2, '0');
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
    const year = String(currentDate.getFullYear());
    const formattedDate = `${day}/${month}/${year}`;

    // Process data
    const header = jsonData[0] as string[];
    const fechaOlaIndex = header.indexOf('fecha_ola');
    
    const dataRows = jsonData.slice(1) as any[][];

    const groupedData: {[key: string]: any[][]} = {};

    dataRows.forEach(row => {
      const dateOlaValue = row[fechaOlaIndex];
      if (dateOlaValue) {
        const date = new Date(dateOlaValue);
        // Add a day to the date to avoid issues with timezone
        date.setDate(date.getDate() + 1);
        const monthName = date.toLocaleString('es-ES', {month: 'long'});
        const currentYear = date.getFullYear();
        const key = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)}_${currentYear}`;
        
        // Create new header without 'fecha_ola'
        const newHeader = header.filter((_h, index) => index !== fechaOlaIndex);

        if (!groupedData[key]) {
          groupedData[key] = [newHeader];
        }

        const newRow: any[] = [];
        const accionIndex = header.indexOf('accion');
        const razonIndex = header.indexOf('razon');
        const revisadoIndex = header.indexOf('revisado');

        header.forEach((h, index) => {
            if (index === fechaOlaIndex) return;

            if (index === accionIndex) {
                newRow.push('Actualizar');
            } else if (index === razonIndex) {
                newRow.push(formattedDate);
            } else if (index === revisadoIndex) {
                newRow.push(1);
            } else {
                newRow.push(row[index]);
            }
        });

        groupedData[key].push(newRow);
      }
    });

    // Create excel workbooks
    const workbooks: {[key: string]: XLSX.WorkBook} = {};
    for (const key in groupedData) {
      const ws = XLSX.utils.aoa_to_sheet(groupedData[key]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'SL03_BackData');
      workbooks[key] = wb;
    }

    // Generate zip
    const zip = new JSZip();
    
    for (const key in workbooks) {
      const fileName = `Insumo_Backdata_Sl_${key}.xlsx`;
      const wb = workbooks[key];
      const excelBinary = XLSX.write(wb, {bookType: 'xlsx', type: 'base64'});
      zip.file(fileName, excelBinary, {base64: true});
    }

    const zipData = await zip.generateAsync({type: 'base64'});
    const zipDataUri = `data:application/zip;base64,${zipData}`;

    return {folderDataUri: zipDataUri};
  }
);
