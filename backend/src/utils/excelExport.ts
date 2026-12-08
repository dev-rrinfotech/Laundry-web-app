import ExcelJS from "exceljs";
import { Response } from "express";

export async function exportToExcel(
  res: Response,
  fileName: string,
  sheetName: string,
  columns: { header: string; key: string; width?: number }[],
  rows: any[]
) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);

  sheet.columns = columns.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width || 18,
  }));

  rows.forEach((row) => sheet.addRow(row));

  sheet.getRow(1).font = { bold: true };

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=${fileName}.xlsx`
  );

  await workbook.xlsx.write(res);
  res.end();
}
