import XLSX from 'xlsx';
import * as path from 'node:path';
import * as fs from 'node:fs';

/**
 * Generate a random alphanumeric string.
 * Corresponds to Java RandomData generator (10 characters).
 */
export function generateRandomAlphanumeric(length = 10): string {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Updates column values in an Excel sheet with new random identifiers (e.g. Inv<random>).
 * Direct TypeScript replacement for com.easemygst.automation.core.ExcelDataDriver.WriteData.
 *
 * @param columnName - The header name to match in row 0 (e.g. 'Document No')
 * @param filenameOrPath - Relative file name in src/data/testData or absolute path
 * @param sheetName - Target worksheet name (defaults to 'EWB Input Data')
 * @returns The generated document identifier string
 */
export function writeData(
  columnName: string,
  filenameOrPath: string,
  sheetName = 'EWB Input Data',
): string {
  const filePath = path.isAbsolute(filenameOrPath)
    ? filenameOrPath
    : path.resolve(process.cwd(), 'src/data/testData', filenameOrPath);

  if (!fs.existsSync(filePath)) {
    throw new Error(
      `[ExcelDataDriver] Test data file not found at: ${filePath}`,
    );
  }

  const workbook = XLSX.readFile(filePath);
  const targetSheetName = workbook.SheetNames.includes(sheetName)
    ? sheetName
    : workbook.SheetNames[0];
  const worksheet = workbook.Sheets[targetSheetName];

  if (!worksheet || !worksheet['!ref']) {
    throw new Error(
      `[ExcelDataDriver] Worksheet "${targetSheetName}" has no data or range in ${filePath}`,
    );
  }

  const range = XLSX.utils.decode_range(worksheet['!ref']);
  let targetCol = -1;

  // Locate column index in header row
  for (let c = range.s.c; c <= range.e.c; ++c) {
    const cellAddress = XLSX.utils.encode_cell({ r: range.s.r, c });
    const cell = worksheet[cellAddress];
    if (
      cell &&
      String(cell.v).trim().toLowerCase() === columnName.trim().toLowerCase()
    ) {
      targetCol = c;
      break;
    }
  }

  const generatedDocNo = `Inv${generateRandomAlphanumeric(10)}`;

  if (targetCol !== -1) {
    for (let r = range.s.r + 1; r <= range.e.r; ++r) {
      const cellAddress = XLSX.utils.encode_cell({ r, c: targetCol });
      worksheet[cellAddress] = {
        t: 's',
        v: generatedDocNo,
      };
    }
  }

  XLSX.writeFile(workbook, filePath);
  return generatedDocNo;
}
