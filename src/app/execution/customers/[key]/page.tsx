import Link from "next/link";
import { notFound } from "next/navigation";
import { Boxes, Coins, LineChart, Repeat } from "lucide-react";
import { AppShell } from "@/components/layouts/AppShell";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/shared/Card";
import { DataNotice } from "@/components/shared/DataNotice";
import { StatCard } from "@/components/shared/StatCard";
import { CustomerStatusBadge } from "@/features/crm/components/CustomerStatusBadge";
import { getCustomerProfile } from "@/features/crm/services/crm.service";
import { MixTable } from "@/features/analysis/components/MixTable";
import { formatNumber, formatTHB } from "@/lib/format";
import { getLang } from "@/lib/i18n-server";
import { requireGroup } from "@/lib/session";

const STATUS_LABEL_LINE: Record<string, { en: string; th: string }> = {
  pending: { en: "Pending", th: "รอดำเนินการ" },
  processing: { en: "Processing", th: "กำลังดำเนินการ" },
  shipped: { en: "Shipped", th: "จัดส่งแล้ว" },
  delivered: { en: "Delivered", th: "ส่งถึงแล้ว" },
  cancelled: { en: "Cancelled", th: "ยกเลิก" },
  returned: { en: "Returned", th: "ตีกลับ" },
};

export default async function CustomerDetailPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;

  const [lang, role, profile] = await Promise.all([
    getLang(),
    requireGroup("execution"),
    getCustomerProfile(decodeURIComponent(key)),
  ]);

  if (!profile) notFound();

  const th = lang === "th";
  const { summary, orders, products } = profile;
  const aov = summary.orders > 0 ? summary.revenueExVat / summary.orders : undefined;

  return (
    <AppShell
      title={summary.name}
      subtitle={
        th
          ? `${summary.memberId ?? "ลูกค้าทั่วไป"}${summary.phone ? ` · ${summary.phone}` : ""}`
          : `${summary.memberId ?? "Walk-in"}${summary.phone ? ` · ${summary.phone}` : ""}`
      }
      lang={lang}
      role={role}
    >
      <DataNotice readiness={profile.readiness} message={profile.message} lang={lang} />

      <Link
        href="/execution/customers"
        className="text-xs font-medium inline-flex items-center gap-1"
        style={{ color: "var(--primary)" }}
      >
        {th ? "← กลับไปรายชื่อลูกค้า" : "← Back to customer directory"}
      </Link>

      <div className="flex items-center gap-2">
        <CustomerStatusBadge status={summary.status} lang={lang} />
        <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>
          {summary.status === "no_orders"
            ? th
              ? "ยังไม่เคยสั่งซื้อ"
              : "Has not placed an order yet"
            : summary.typicalGapDays === null || summary.daysSinceLastOrder === null
              ? th
                ? "ยังซื้อครั้งเดียว ยังไม่มีจังหวะให้เทียบ"
                : "Only one order so far — no rhythm to compare against yet"
              : th
                ? `ปกติซื้อทุก ${formatNumber(summary.typicalGapDays)} วัน · ล่าสุดเมื่อ ${formatNumber(summary.daysSinceLastOrder)} วันก่อน`
                : `Usually orders every ${formatNumber(summary.typicalGapDays)} days · last order ${formatNumber(summary.daysSinceLastOrder)} days ago`}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label={th ? "รายได้สะสม (ไม่รวม VAT)" : "Lifetime revenue, ex-VAT"}
          value={formatTHB(summary.revenueExVat)}
          icon={Coins}
        />
        <StatCard
          label={th ? "กำไรขั้นต้นสะสม" : "Lifetime gross profit"}
          value={formatTHB(summary.grossProfit)}
          icon={LineChart}
        />
        <StatCard
          label={th ? "จำนวนออเดอร์" : "Orders"}
          value={formatNumber(summary.orders)}
          icon={Boxes}
        />
        <StatCard
          label={th ? "มูลค่าเฉลี่ยต่อออเดอร์" : "Average order value"}
          value={aov === undefined ? "—" : formatTHB(aov)}
          icon={Repeat}
        />
      </div>

      <Card className="p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
          <Field label={th ? "รหัสสมาชิก" : "Member ID"} value={summary.memberId ?? (th ? "ไม่มี (ลูกค้าทั่วไป)" : "None (walk-in)")} />
          <Field label={th ? "เบอร์โทร" : "Phone"} value={summary.phone ?? "—"} />
          <Field label={th ? "เลขประจำตัวผู้เสียภาษี" : "Tax ID"} value={summary.taxId ?? "—"} />
          <Field label={th ? "ที่อยู่ที่บันทึกไว้" : "Saved address"} value={summary.addressLine ?? "—"} />
          <Field label={th ? "ซื้อครั้งแรก" : "First order"} value={summary.firstOrder ?? "—"} />
          <Field label={th ? "ซื้อล่าสุด" : "Last order"} value={summary.lastOrder ?? "—"} />
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{th ? "สินค้าที่ซื้อ" : "Products bought"}</CardTitle>
          <CardDescription>
            {th
              ? "ตลอดอายุลูกค้า สัดส่วนเทียบกับรายได้รวมของลูกค้าคนนี้"
              : "Lifetime, share measured against this customer's own total revenue"}
          </CardDescription>
        </CardHeader>
        <MixTable rows={products} lang={lang} emptyText={th ? "ไม่มีข้อมูลสินค้า" : "No product data."} />
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{th ? "ประวัติการสั่งซื้อ" : "Order history"}</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                {[
                  th ? "วันที่" : "Date",
                  th ? "เลขที่" : "Order no.",
                  th ? "ช่องทาง" : "Channel",
                  th ? "ชิ้น" : "Units",
                  th ? "ยอด (ไม่รวม VAT)" : "Revenue, ex-VAT",
                  th ? "สถานะ" : "Status",
                ].map((h, i) => (
                  <th
                    key={h}
                    className={`px-4 py-2 font-medium ${i >= 3 && i <= 4 ? "text-right" : "text-left"}`}
                    style={{ color: "var(--color-ink-muted)" }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-8" style={{ color: "var(--color-ink-muted)" }}>
                    {th ? "ยังไม่มีประวัติการสั่งซื้อ" : "No order history."}
                  </td>
                </tr>
              )}
              {orders.map((o) => (
                <tr key={o.orderNo}>
                  <td className="tabular px-4 py-2" style={{ color: "var(--color-ink)" }}>
                    {o.date}
                  </td>
                  <td className="px-4 py-2 font-mono" style={{ color: "var(--color-ink)" }}>
                    {o.orderNo}
                  </td>
                  <td className="px-4 py-2" style={{ color: "var(--color-ink-muted)" }}>
                    {o.channel}
                  </td>
                  <td className="tabular px-4 py-2 text-right" style={{ color: "var(--color-ink-muted)" }}>
                    {formatNumber(o.units)}
                  </td>
                  <td className="tabular px-4 py-2 text-right" style={{ color: "var(--color-ink)" }}>
                    {formatTHB(o.revenueExVat)}
                  </td>
                  <td className="px-4 py-2" style={{ color: "var(--color-ink-muted)" }}>
                    {STATUS_LABEL_LINE[o.status]?.[th ? "th" : "en"] ?? o.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppShell>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span style={{ color: "var(--muted-foreground)" }}>{label}</span>
      <span className="font-medium mt-0.5" style={{ color: "var(--foreground)" }}>
        {value}
      </span>
    </div>
  );
}
