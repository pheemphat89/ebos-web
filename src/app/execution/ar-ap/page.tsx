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

      <LedgerTable
        rows={book.rows}
        lang={lang}
        today={book.today}
        disabled={blocked}
        disabledReason={reason}
      />

      <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
        {th
          ? "ลูกหนี้เป็นยอดรวม VAT ตามที่ลูกค้าต้องชำระ · เจ้าหนี้จากใบสั่งซื้อเป็นยอดไม่รวม VAT รวมค่าขนส่งและอากร ตามที่ซัพพลายเออร์วางบิล · สถานะคำนวณจากยอดและวันครบกำหนด ไม่ได้เลือกเอง · การรับ-จ่ายเงินไม่กระทบรายงาน P&L ซึ่งบันทึกตามเกณฑ์คงค้าง"
          : "Receivables are inc-VAT — what the customer owes. Payables from purchase orders are ex-VAT plus landed cost, matching what the supplier invoices. Status is derived from the amount and the due date, never picked. Recording a payment does not move the P&L, which is accrual: an invoice is revenue when it is raised, not when it is paid."}
      </p>
    </AppShell>
  );
}
