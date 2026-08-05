import { AppShell } from "@/components/layouts/AppShell";
import { DataNotice } from "@/components/shared/DataNotice";
import { LedgerFilters } from "@/features/ledger/components/LedgerFilters";
import { LedgerSummary } from "@/features/ledger/components/LedgerSummary";
import { LedgerTable } from "@/features/ledger/components/LedgerTable";
import { UnbilledPanel } from "@/features/ledger/components/UnbilledPanel";
import { getLedgerBook } from "@/features/ledger/services/ledger.service";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { readinessReason } from "@/lib/readiness";
import { requireGroup } from "@/lib/session";

type Search = Record<string, string | string[] | undefined>;

function one(params: Search, key: string): string | undefined {
  const value = params[key];
  const single = Array.isArray(value) ? value[0] : value;
  return single && single !== "" && single !== "all" ? single : undefined;
}

const ITEMS_PER_PAGE = 20;

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;

  const filter = {
    kind: one(params, "kind"),
    status: one(params, "status"),
    bucket: one(params, "bucket"),
    from: one(params, "from"),
    to: one(params, "to"),
    search: one(params, "search"),
  };

  const rawPage = one(params, "page");
  const page = rawPage ? Math.max(1, Number(rawPage)) : 1;

  const [lang, role, book] = await Promise.all([
    getLang(),
    requireGroup("execution"),
    getLedgerBook(filter),
  ]);

  const th = lang === "th";
  const blocked = book.readiness !== "ok";
  const reason = readinessReason(book.readiness, lang);

  // The export carries the same query as the page, so the download is
  // always exactly what is on screen.
  const query = new URLSearchParams(
    Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1]))
  ).toString();

  // Pagination
  const start = (page - 1) * ITEMS_PER_PAGE;
  const end = start + ITEMS_PER_PAGE;
  const paginatedRows = book.rows.slice(start, end);
  const hasNextPage = end < book.rows.length;
  const hasPrevPage = page > 1;

  const filterParams = new URLSearchParams(
    Object.entries(filter).filter((entry): entry is [string, string] => Boolean(entry[1]))
  );
  const nextPageUrl = new URLSearchParams(filterParams);
  nextPageUrl.set("page", String(page + 1));
  const prevPageUrl = new URLSearchParams(filterParams);
  if (page > 2) prevPageUrl.set("page", String(page - 1));

  return (
    <AppShell
      title={tr("arApEntry", lang)}
      subtitle={
        th
          ? "ลูกหนี้และเจ้าหนี้ ตั้งต้นจากใบขาย ใบสั่งซื้อ และค่าใช้จ่ายที่บันทึกไว้"
          : "Receivables and payables, raised from the sales orders, purchase orders and expenses you already have"
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={book.readiness} message={book.message} lang={lang} />

      <LedgerSummary book={book} lang={lang} />

      <div
        className="w-full py-3 px-4 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2"
        style={{
          backgroundColor: "var(--card)",
          borderColor: "var(--border)",
          color: "var(--primary)",
          opacity: blocked ? 0.5 : 1,
          pointerEvents: blocked ? "none" : "auto",
        }}
      >
        <span>+</span>
        <span>{th ? "ลูกหนี้/เจ้าหนี้ใหม่" : "New AR/AP entry"}</span>
      </div>

      <UnbilledPanel
        unbilled={book.unbilled}
        lang={lang}
        disabled={blocked}
        disabledReason={reason}
      />

      <LedgerFilters
        filter={filter}
        lang={lang}
        exportHref={`/execution/ar-ap/export${query ? `?${query}` : ""}`}
      />

      <div>
        <LedgerTable
          rows={paginatedRows}
          lang={lang}
          today={book.today}
          disabled={blocked}
          disabledReason={reason}
        />

        {(hasNextPage || hasPrevPage) && (
          <div className="flex items-center justify-between gap-3 mt-3 text-xs" style={{ color: "var(--muted-foreground)" }}>
            <span>
              {th ? `รายการ ${start + 1}–${end} จาก ${book.rows.length}` : `Items ${start + 1}–${end} of ${book.rows.length}`}
            </span>
            <div className="flex gap-2">
              {hasPrevPage && (
                <a
                  href={`/execution/ar-ap?${prevPageUrl}`}
                  className="px-3 py-1.5 rounded-lg border text-xs font-medium"
                  style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
                >
                  {th ? "← ก่อนหน้า" : "← Previous"}
                </a>
              )}
              {hasNextPage && (
                <a
                  href={`/execution/ar-ap?${nextPageUrl}`}
                  className="px-3 py-1.5 rounded-lg border text-xs font-medium"
                  style={{ borderColor: "var(--border)", color: "var(--foreground)" }}
                >
                  {th ? "ถัดไป →" : "Next →"}
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? "ลูกหนี้เป็นยอดรวม VAT ตามที่ลูกค้าต้องชำระ · เจ้าหนี้จากใบสั่งซื้อเป็นยอดไม่รวม VAT รวมค่าขนส่งและอากร ตามที่ซัพพลายเออร์วางบิล · สถานะคำนวณจากยอดและวันครบกำหนด ไม่ได้เลือกเอง · การรับ-จ่ายเงินไม่กระทบรายงาน P&L ซึ่งบันทึกตามเกณฑ์คงค้าง"
          : "Receivables are inc-VAT — what the customer owes. Payables from purchase orders are ex-VAT plus landed cost, matching what the supplier invoices. Status is derived from the amount and the due date, never picked. Recording a payment does not move the P&L, which is accrual: an invoice is revenue when it is raised, not when it is paid."}
      </p>
    </AppShell>
  );
}
