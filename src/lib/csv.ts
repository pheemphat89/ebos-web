/**
 * CSV parsing and serialisation.
 *
 * Client-safe: files are read in the browser and only parsed rows travel
 * to the server, which re-validates everything before writing.
 */

export interface ParsedCsv {
  headers: string[];
  records: Record<string, string>[];
}

function parseLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells.map((c) => c.trim());
}

/**
 * The leading BOM makes Excel open the file as UTF-8, so Thai text and
 * the ฿ sign survive a round trip. Without it Excel guesses the local
 * codepage and mangles both.
 */
export function buildCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const escape = (cell: string | number | null | undefined): string => {
    const s = cell === null || cell === undefined ? "" : String(cell);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))];
  return "﻿" + lines.join("\r\n");
}

export function parseCsv(text: string): ParsedCsv | { error: string } {
  const lines = text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return { error: "The file needs a header row and at least one data row." };

  const headers = parseLine(lines[0]!).map((h) => h.toLowerCase());
  const records = lines.slice(1).map((line) => {
    const cells = parseLine(line);
    const record: Record<string, string> = {};
    headers.forEach((h, i) => {
      record[h] = cells[i] ?? "";
    });
    return record;
  });

  return { headers, records };
}
