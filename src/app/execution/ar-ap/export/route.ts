import { getLedgerBook } from "@/features/ledger/services/ledger.service";
import { AGEING_LABEL } from "@/domain/period";
import { buildCsv } from "@/lib/csv";

/**
 * GET /execution/ar-ap/export?kind=&status=&bucket=&from=&to=&search=
 *
 * The rows on screen, with the same filters and the same function, so the
 * file and the page cannot disagree about what "overdue receivables" means.
 *
 * Both statuses are exported. `status_stored` is what the row holds and
 * `status` is what the amounts and the due date say — and where they
 * differ, that difference is the most useful column in the file.
 */
const COLUMNS = [
  "kind",
  "doc_no",
  "counterparty",
  "channel",
  "source_document",
  "issue_date",
  "due_date",
  "days_overdue",
  "ageing_bucket",
  "amount",
  "paid_amount",
  "outstanding",
  "status",
  "status_stored",
  "document_amount",
  "note",
] as const;

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;

  const filter = {
    kind: params.get("kind") ?? undefined,
    status: params.get("status") ?? undefined,
    bucket: params.get("bucket") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    search: params.get("search") ?? undefined,
  };

  const book = await getLedgerBook(filter);

  if (book.readiness !== "ok") {
    return new Response(`Cannot export: ${book.message ?? book.readiness}`, { status: 409 });
  }

  const rows = book.rows.map((row) => [
    row.kind,
    row.doc_no,
    row.counterparty,
    row.channel ?? "",
    row.sourceLabel,
    row.issue_date,
    row.due_date,
    row.daysOverdue,
    AGEING_LABEL[row.bucket].en,
    row.amount,
    row.paid_amount,
    Math.round((row.amount - row.paid_amount) * 100) / 100,
    row.derivedStatus,
    row.status,
    row.documentAmount ?? "",
    row.note ?? "",
  ]);

  const csv = buildCsv([...COLUMNS], rows);

  const range = [filter.from, filter.to].filter(Boolean).join("_to_");
  const kind = filter.kind && filter.kind !== "all" ? `-${filter.kind}` : "";
  const suffix = range ? `-${range}` : "";

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ebos-ar-ap${kind}${suffix}.csv"`,
    },
  });
}
