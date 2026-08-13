import * as XLSX from "xlsx";

/** Exporte des lignes en fichier .xlsx (bibliothèque SheetJS / xlsx, gratuite). */
export function exportToExcel(
  rows: Record<string, string | number | undefined | null>[],
  options: { sheetName: string; fileName: string },
): void {
  const data =
    rows.length > 0
      ? rows
      : [{ Info: "Aucune donnée à exporter" }];

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, options.sheetName.slice(0, 31));
  XLSX.writeFile(workbook, options.fileName.endsWith(".xlsx")
    ? options.fileName
    : `${options.fileName}.xlsx`);
}

export function stampFileName(prefix: string): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${prefix}_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}
