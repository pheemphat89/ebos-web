import { getPnlReport } from "@/features/pnl/services/pnl.service";
import {
  MONTH_SCENARIOS,
  percentOf,
  SCENARIO_LABEL,
  YEAR_SCENARIOS,
} from "@/features/pnl/types/pnl-statement";
import { getLang } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import { buildXlsx, XF, type Cell } from "@/lib/xlsx";

/**
 * GET /reports/pnl/export?year=2026
 *
 * The statement on screen, as a real .xlsx.
 *
 * ONE HEADER ROW, not the two-level one the page draws. On screen a month
 * spans its three scenario columns and that reads well; in a spreadsheet
 * it breaks every filter, sort and pivot the reader will reach for within
 * a minute of opening the file. So each column names itself in full —
 * "Jan Bud", "Jan Fcst", "Jan Act" — and the file stays a data table.
 *
 * Values carry satang. The grid rounds to whole baht because 39 columns of
 * decimals is unreadable; a file someone is going to total in Excel must
 * not, or the total will disagree with the report by a few baht for no
 * reason anyone can find.
 */
export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const requested = Number(params.get("year"));
  const year =
    Number.isInteger(requested) && requested > 1999 && requested < 2101
      ? requested
      : new Date().getUTCFullYear();

  const [lang, report] = await Promise.all([getLang(), getPnlReport(year)]);

  if (report.readiness !== "ok") {
    return new Response(`Cannot export: ${report.message ?? report.readiness}`, { status: 409 });
  }

  const th = lang === "th";
  const monthKeys = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  const rows: Cell[][] = [];

  rows.push([
    {
      value: th
        ? `งบกำไรขาดทุน ปี ${year + 543} (ไม่รวม VAT, บาท)`
        : `Profit & Loss — FY ${year} (ex-VAT, THB)`,
      style: XF.bold,
    },
  ]);
  rows.push([
    {
      value: th
        ? "ยอดจริงมาจากรายการขายและค่าใช้จ่ายที่บันทึกแล้ว งบประมาณและคาดการณ์มาจากแผนที่คีย์ไว้ ยอดรวมทั้งปีคือผลรวม 12 เดือน"
        : "Actuals are derived from sales orders and posted expenses; Budget and Forecast are the keyed plan. The FY column is the sum of the twelve months.",
    },
  ]);
  rows.push([]);

  const header: Cell[] = [
    { value: th ? "รายการ" : "Line item", style: XF.header },
    { value: th ? "รหัส" : "Code", style: XF.header },
  ];
  for (const month of months) {
    for (const scenario of MONTH_SCENARIOS) {
      header.push({
        value: `${tr(monthKeys[month - 1], lang)} ${SCENARIO_LABEL[scenario][lang]}`,
        style: XF.headerRight,
      });
    }
  }
  for (const scenario of YEAR_SCENARIOS) {
    header.push({
      value: `${th ? `รวม ${year + 543}` : `FY ${year}`} ${SCENARIO_LABEL[scenario][lang]}`,
      style: XF.headerRight,
    });
  }
  rows.push(header);

  for (const row of report.statement.rows) {
    const emphasised = row.weight !== "detail";
    const line: Cell[] = [
      // Every row is written — the file has no fold, and an export that
      // silently dropped whatever happened to be collapsed on screen would
      // be a different document each time it was taken. Detail lines are
      // indented instead, which is the only hierarchy a flat sheet has.
      { value: (row.parent ? "    " : "") + row.label[lang], style: emphasised ? XF.bold : XF.text },
      { value: row.code ?? "", style: XF.text },
    ];

    for (const month of months) {
      for (const scenario of MONTH_SCENARIOS) {
        line.push({
          value: round2(row.series.months[month - 1][scenario]),
          style: emphasised ? XF.moneyBold : XF.money,
        });
      }
    }
    for (const scenario of YEAR_SCENARIOS) {
      line.push({ value: round2(row.series.total[scenario]), style: XF.moneyBold });
    }
    rows.push(line);

    if (!row.percentToRevenue) continue;

    const percentLine: Cell[] = [
      { value: `${row.label[lang]} — ${th ? "% ต่อรายได้" : "% to revenue"}` },
      { value: "" },
    ];
    for (const month of months) {
      for (const scenario of MONTH_SCENARIOS) {
        percentLine.push({
          // Written as a ratio with a percent number format, not as a
          // pre-multiplied 18.5. A cell holding 0.185 formatted as a
          // percentage is still a number Excel can average and chart; one
          // holding 18.5 is a number that silently means something else.
          value: percentOf(row.series.months[month - 1][scenario], report.statement.revenue.months[month - 1][scenario]),
          style: XF.percent,
        });
      }
    }
    for (const scenario of YEAR_SCENARIOS) {
      percentLine.push({
        value: percentOf(row.series.total[scenario], report.statement.revenue.total[scenario]),
        style: XF.percent,
      });
    }
    rows.push(percentLine);
  }

  const file = buildXlsx({
    name: th ? `กำไรขาดทุน ${year}` : `P&L ${year}`,
    columnWidths: [34, 11, ...Array(MONTH_SCENARIOS.length * 12 + YEAR_SCENARIOS.length).fill(11)],
    rows,
    // Below the header, right of the code column: the line item stays
    // visible while scrolling out to December.
    freeze: { rows: 4, columns: 2 },
  });

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="ebos-pnl-${year}.xlsx"`,
      "Content-Length": String(file.length),
    },
  });
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
