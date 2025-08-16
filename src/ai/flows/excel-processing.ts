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
    const workbook = XLSX.read(excelData);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, {header: 'array'}) as any[][];

    // Get current date
    const currentDate = new Date();
    const day = String(currentDate.getDate()).padStart(2, '0');
    const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
    const year = String(currentDate.getFullYear());
    const formattedDate = `${day}/${month}/${year}`;

    // Process data
    const header = jsonData[0] as string[];
    const dataRows = jsonData.slice(1) as any[][];

    const groupedData: {[key: string]: any[][]} = {};

    dataRows.forEach(row => {
      const dateOla = row[0];
      if (dateOla) {
        const date = new Date(dateOla);
        const monthName = date.toLocaleString('default', {month: 'long'});
        const year = date.getFullYear();
        const key = `${monthName}_${year}`;

        if (!groupedData[key]) {
          groupedData[key] = [header.filter(h => h !== 'fecha_ola')]; //remove fecha_ola column
        }

        const newRow = row.filter((_val, index) => header[index] !== 'fecha_ola'); //remove fecha_ola column
        newRow[header.indexOf('accion')] = 'Actualizar';
        newRow[header.indexOf('razon')] = formattedDate;
        newRow[header.indexOf('revisado')] = 1;

        groupedData[key].push(newRow);
      }
    });

    // Create excel workbooks
    const workbooks: {[key: string]: XLSX.WorkBook} = {};
    for (const key in groupedData) {
      const ws = XLSX.utils.aoa_to_sheet(groupedData[key]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
      workbooks[key] = wb;
    }

    // Generate zip
    const zip = await import('jszip');
    const zipFile = new zip.default();

    for (const key in workbooks) {
      const fileName = `Insumo_Backdata_Sl_${key}.xlsx`;
      const wb = workbooks[key];
      const excelBinary = XLSX.write(wb, {bookType: 'xlsx', type: 'base64'});
      zipFile.file(fileName, excelBinary, {base64: true});
    }

    const zipData = await zipFile.generateAsync({type: 'base64'});
    const zipDataUri = `data:application/zip;base64,${zipData}`;

    return {folderDataUri: zipDataUri};
  }
);
