import ExcelJS from "exceljs";

/** Review item #9 — "Admin should be able to download .csv and .xlsx versions of the filled
 *  form along with the .pdf option." Takes the exact same {key,label} columns and row objects
 *  as lib/csv.ts's toCsv(), so the CSV and XLSX exports can never drift apart in structure —
 *  one shared row-building pass (lib/submission-export.ts), two output formats. */
export async function toXlsxBuffer(rows: Record<string, string | number>[], columns: { key: string; label: string }[], sheetName = "Data"): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetName.slice(0, 31)); // Excel's own 31-char sheet-name limit

  sheet.columns = columns.map((c) => ({ header: c.label, key: c.key, width: Math.min(40, Math.max(12, c.label.length + 2)) }));
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  for (const row of rows) sheet.addRow(row);

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export function xlsxResponse(filename: string, buffer: Buffer): Response {
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
