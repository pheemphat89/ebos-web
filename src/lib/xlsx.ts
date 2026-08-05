import { deflateRawSync } from "node:zlib";

/**
 * A minimal .xlsx writer.
 *
 * WHY NOT CSV. Everything else in EBOS exports CSV, and for a flat list of
 * orders that is the right file: one row per record, opens anywhere, no
 * formatting to disagree with. A P&L is not a flat list. It is 39 columns
 * of currency under a two-level header, with percentage rows interleaved,
 * and in CSV all of that arrives as unformatted text that Excel guesses
 * at — a column of "1234.56" strings the reader has to re-format before
 * they can total anything.
 *
 * WHY NOT A LIBRARY. The alternative is a dependency measured in megabytes
 * for a feature that needs four XML files and a zip. The whole format used
 * here is: an OPC package (a zip with a content-types part), a workbook
 * pointing at one sheet, a styles part, and the sheet itself with inline
 * strings. No shared string table — it saves bytes on documents with heavy
 * text repetition, and a P&L is almost entirely numbers.
 *
 * WHY NOT SpreadsheetML (.xls XML). It is simpler to emit, and Excel 2016
 * onward greets it with a "the file format and extension don't match"
 * warning that makes a working export look broken.
 *
 * No `server-only` marker, deliberately. `node:zlib` already makes a
 * client import fail at build time, loudly and with a better message; and
 * a hand-rolled ZIP writer is exactly the kind of code that has to be
 * runnable from a test file rather than only from a running server.
 */

export type CellValue = string | number | null;

/** Indexes into the fixed cellXfs list built in STYLES below. */
export const XF = {
  text: 0,
  bold: 1,
  money: 2,
  moneyBold: 3,
  percent: 4,
  header: 5,
  headerRight: 6,
} as const;

export type StyleId = (typeof XF)[keyof typeof XF];

export interface Cell {
  value: CellValue;
  style?: StyleId;
}

export interface Sheet {
  name: string;
  /** Column widths in Excel's character units. */
  columnWidths: number[];
  rows: Cell[][];
  /** Rows and columns to keep on screen while scrolling. */
  freeze?: { rows: number; columns: number };
}

export function buildXlsx(sheet: Sheet): Buffer {
  return zip([
    { name: "[Content_Types].xml", data: text(CONTENT_TYPES) },
    { name: "_rels/.rels", data: text(ROOT_RELS) },
    { name: "xl/workbook.xml", data: text(workbookXml(sheet.name)) },
    { name: "xl/_rels/workbook.xml.rels", data: text(WORKBOOK_RELS) },
    { name: "xl/styles.xml", data: text(STYLES) },
    { name: "xl/worksheets/sheet1.xml", data: text(sheetXml(sheet)) },
  ]);
}

// ---------------------------------------------------------------------
// Sheet
// ---------------------------------------------------------------------

/** A1, ..., Z1, AA1 — needed here because a P&L runs past column Z. */
export function columnName(index: number): string {
  let name = "";
  let n = index;
  while (n >= 0) {
    name = String.fromCharCode(65 + (n % 26)) + name;
    n = Math.floor(n / 26) - 1;
  }
  return name;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sheetXml(sheet: Sheet): string {
  const cols = sheet.columnWidths
    .map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`)
    .join("");

  const rows = sheet.rows
    .map((cells, rowIndex) => {
      const r = rowIndex + 1;
      const body = cells
        .map((cell, columnIndex) => {
          const ref = `${columnName(columnIndex)}${r}`;
          const style = cell.style ? ` s="${cell.style}"` : "";
          if (cell.value === null || cell.value === "") return "";
          if (typeof cell.value === "number") {
            // Excel stores NaN and Infinity as neither; writing them
            // produces a file Excel repairs by discarding the sheet.
            const safe = Number.isFinite(cell.value) ? cell.value : 0;
            return `<c r="${ref}"${style}><v>${safe}</v></c>`;
          }
          return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.value)}</t></is></c>`;
        })
        .join("");
      return `<row r="${r}">${body}</row>`;
    })
    .join("");

  const freeze = sheet.freeze
    ? `<pane xSplit="${sheet.freeze.columns}" ySplit="${sheet.freeze.rows}" topLeftCell="${columnName(sheet.freeze.columns)}${sheet.freeze.rows + 1}" activePane="bottomRight" state="frozen"/>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView tabSelected="1" workbookViewId="0">${freeze}</sheetView></sheetViews><cols>${cols}</cols><sheetData>${rows}</sheetData></worksheet>`;
}

// ---------------------------------------------------------------------
// Fixed parts
// ---------------------------------------------------------------------

const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;

const ROOT_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;

const WORKBOOK_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;

function workbookXml(sheetName: string): string {
  // Excel rejects a sheet name over 31 characters or containing : \ / ? * [ ]
  const safe = escapeXml(sheetName.replace(/[:\\/?*[\]]/g, "-").slice(0, 31));
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${safe}" sheetId="1" r:id="rId1"/></sheets></workbook>`;
}

/**
 * Two custom formats:
 *   164 — currency with a red negative in brackets, which is how a P&L
 *         prints a loss, and a dash for zero so blank months read as
 *         blank rather than as nothing earned.
 *   165 — one decimal percent, matching the on-screen % to revenue.
 *
 * The cellXfs order below IS the XF map at the top of this file. Adding a
 * style means appending here and there in the same step.
 */
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00;[Red](#,##0.00);&quot;-&quot;"/><numFmt numFmtId="165" formatCode="0.0%;[Red]-0.0%;&quot;-&quot;"/></numFmts><fonts count="3"><font><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FF334155"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

// ---------------------------------------------------------------------
// Zip
//
// Deflate, no data descriptors, no zip64. The whole archive is a few tens
// of kilobytes, so none of the cases those features exist for can arise.
// ---------------------------------------------------------------------

function text(value: string): Buffer {
  return Buffer.from(value, "utf8");
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c;
  }
  return table;
})();

function crc32(buffer: Buffer): number {
  let c = -1;
  for (let i = 0; i < buffer.length; i++) c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

interface Entry {
  name: string;
  data: Buffer;
}

/** DOS timestamp for 1980-01-01, so the archive is byte-identical run to run. */
const DOS_DATE = 0x0021;
const DOS_TIME = 0;

function zip(entries: readonly Entry[]): Buffer {
  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const compressed = deflateRawSync(entry.data);
    const crc = crc32(entry.data);

    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4); // version needed
    header.writeUInt16LE(0, 6); // flags
    header.writeUInt16LE(8, 8); // deflate
    header.writeUInt16LE(DOS_TIME, 10);
    header.writeUInt16LE(DOS_DATE, 12);
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(entry.data.length, 22);
    header.writeUInt16LE(name.length, 26);
    header.writeUInt16LE(0, 28); // extra field length
    local.push(header, name, compressed);

    const directory = Buffer.alloc(46);
    directory.writeUInt32LE(0x02014b50, 0);
    directory.writeUInt16LE(20, 4); // version made by
    directory.writeUInt16LE(20, 6); // version needed
    directory.writeUInt16LE(0, 8);
    directory.writeUInt16LE(8, 10);
    directory.writeUInt16LE(DOS_TIME, 12);
    directory.writeUInt16LE(DOS_DATE, 14);
    directory.writeUInt32LE(crc, 16);
    directory.writeUInt32LE(compressed.length, 20);
    directory.writeUInt32LE(entry.data.length, 24);
    directory.writeUInt16LE(name.length, 28);
    directory.writeUInt16LE(0, 30); // extra
    directory.writeUInt16LE(0, 32); // comment
    directory.writeUInt16LE(0, 34); // disk number
    directory.writeUInt16LE(0, 36); // internal attributes
    directory.writeUInt32LE(0, 38); // external attributes
    directory.writeUInt32LE(offset, 42);
    central.push(directory, name);

    offset += header.length + name.length + compressed.length;
  }

  const directoryBuffer = Buffer.concat(central);

  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4); // this disk
  end.writeUInt16LE(0, 6); // disk with the directory
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directoryBuffer.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20); // comment length

  return Buffer.concat([...local, directoryBuffer, end]);
}
