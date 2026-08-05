import { AGEING_LABEL } from "@/domain/period";
import { formatNumber, formatTHB } from "@/lib/format";
import { KIND_LABEL } from "../types/ledger";
import type { LedgerBook } from "../services/ledger.service";
import type { Lang } from "@/lib/i18n";

/**
 * The position, then the ageing.
 *
 * Receivable minus payable is shown as a net figure because that is the
 * question an owner asks first — am I owed more than I owe. It is NOT a
 * cash forecast: a receivable due in sixty days and a payable due on
 * Friday net to a comfortable number and an empty bank account, which is
 * exactly why the ageing table sits directly underneath.
 */
export function LedgerSummary({ book, lang }: { book: LedgerBook; lang: Lang }) {
  const th = lang === "th";
  const net = book.totals.ar.outstanding - book.totals.ap.outstanding;

  const cards = [
    {
      key: "ar",
      label: th ? "ลูกหนี้คงค้าง" : "Receivable outstanding",
      value: book.totals.ar.outstanding,
      colour: "#059669",
      sub: th
        ? `${formatNumber(book.totals.ar.count)} ใบ · เกินกำหนด ${formatNumber(book.totals.ar.overdueCount)}`
        : `${formatNumber(book.totals.ar.count)} open · ${formatNumber(book.totals.ar.overdueCount)} overdue`,
      overdue: book.totals.ar.overdue,
    },
    {
      key: "ap",
      label: th ? "เจ้าหนี้คงค้าง" : "Payable outstanding",
      value: book.totals.ap.outstanding,
      colour: "#d97706",
      sub: th
        ? `${formatNumber(book.totals.ap.count)} ใบ · เกินกำหนด ${formatNumber(book.totals.ap.overdueCount)}`
        : `${formatNumber(book.totals.ap.count)} open · ${formatNumber(book.totals.ap.overdueCount)} overdue`,
      overdue: book.totals.ap.overdue,
    },
    {
      key: "net",
      label: th ? "สุทธิ (ลูกหนี้ − เจ้าหนี้)" : "Net position (AR − AP)",
      value: net,
      colour: net >= 0 ? "#0284c7" : "#dc2626",
      sub: th ? "ยังไม่ใช่ประมาณการกระแสเงินสด" : "not a cash forecast — see the ageing below",
      overdue: 0,
    },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {cards.map((card) => (
          <div
            key={card.key}
            className="rounded-xl border px-4 py-3"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
          >
            <div className="text-xs font-medium" style={{ color: "var(--muted-foreground)" }}>
              {card.label}
            </div>
            <div className="mt-1 font-mono text-lg font-semibold" style={{ color: card.colour }}>
              {formatTHB(card.value)}
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: "var(--muted-foreground)" }}>
              {card.sub}
            </div>
            {card.overdue > 0 && (
              <div className="text-[11px] mt-1 font-medium" style={{ color: "#b91c1c" }}>
                {formatTHB(card.overdue)} {th ? "เกินกำหนด" : "of it overdue"}
              </div>
            )}
          </div>
        ))}
      </div>

      <div
        className="rounded-xl border overflow-x-auto"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <table className="w-full text-xs min-w-[560px]">
          <thead>
            <tr style={{ backgroundColor: "var(--muted)" }}>
              <th className="text-left px-3 py-2 font-semibold" style={{ color: "var(--muted-foreground)" }}>
                {th ? "อายุหนี้" : "Ageing"}
              </th>
              {book.ageing.ar.map((row) => (
                <th
                  key={row.bucket}
                  className="text-right px-3 py-2 font-semibold whitespace-nowrap"
                  style={{ color: row.bucket === "current" ? "var(--muted-foreground)" : "#b45309" }}
                >
                  {AGEING_LABEL[row.bucket][lang]}
                </th>
              ))}
              <th className="text-right px-3 py-2 font-semibold" style={{ color: "var(--foreground)" }}>
                {th ? "รวม" : "Total"}
              </th>
            </tr>
          </thead>
          <tbody>
            {(["ar", "ap"] as const).map((kind) => (
              <tr key={kind} className="border-t" style={{ borderColor: "var(--border)" }}>
                <th
                  scope="row"
                  className="text-left px-3 py-2 font-semibold"
                  style={{ color: "var(--foreground)" }}
                >
                  {KIND_LABEL[kind][lang]}
                </th>
                {book.ageing[kind].map((row) => (
                  <td
                    key={row.bucket}
                    className="text-right px-3 py-2 font-mono"
                    style={{
                      color:
                        row.amount === 0
                          ? "var(--muted-foreground)"
                          : row.bucket === "current"
                            ? "var(--foreground)"
                            : "#b91c1c",
                    }}
                    title={`${row.count} ${th ? "ใบ" : row.count === 1 ? "document" : "documents"}`}
                  >
                    {row.amount === 0 ? "—" : formatTHB(row.amount)}
                  </td>
                ))}
                <td className="text-right px-3 py-2 font-mono font-semibold" style={{ color: "var(--foreground)" }}>
                  {formatTHB(book.totals[kind].outstanding)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p
          className="px-3 py-2 text-[11px] border-t"
          style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}
        >
          {th
            ? `นับตามวันครบกำหนด ณ ${book.today} — ยอดคงค้างคือจำนวนเงินที่ยังไม่ได้ชำระ ไม่ใช่มูลค่าใบทั้งใบ ตัวเลขสรุปนี้คิดจากทุกรายการ ไม่ขึ้นกับตัวกรองด้านล่าง`
            : `Aged on the due date as at ${book.today}. Amounts are what is still unpaid, not the document total. These figures cover the whole book — the filters below do not move them.`}
        </p>
      </div>
    </div>
  );
}
