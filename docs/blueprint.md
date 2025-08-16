# **App Name**: Excel Splitter Pro

## Core Features:

- File Upload: Upload an Excel file containing data with a 'fecha_ola' column, along with 'id_ticket', 'id_item', 'cantidad', 'precios_local', 'id_ref', 'accion', 'razon', and 'revisado' columns.
- File Processing: Uses AI tool to process and separate the excel file by month and year found in 'fecha_ola'. The file outputs do not include the 'fecha_ola' column and change the accion and razon columns.
- Folder output download: Provides a folder download for the files processed by month and year, named like 'Insumo_Backdata_Sl_Month_Year.xlsx'.
- Automated Current Date for Files: The tool uses the date the files are generated and adds that as a fixed date in the 'razon' column for all processed excel files
- Column Revision: The tool fills '1' as the 'revisado' column for all rows.

## Style Guidelines:

- Primary color: Sky blue (#87CEEB) for a clean and professional look, evocative of data and clarity.
- Background color: Very light blue (#F0F8FF), nearly white, to ensure readability and minimize distraction.
- Accent color: Soft green (#98FB98), for buttons and elements, signaling success and action.
- Font: 'Inter', a sans-serif font, is used for all text elements to provide a modern and readable interface.
- Clean, tabular layouts for displaying data, ensuring readability and ease of use.
- Simple and clear icons to represent actions like upload, download, and processing.