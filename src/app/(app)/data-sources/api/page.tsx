import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { Card } from "@/components/ui/card";
import { listApiKeys } from "@/features/ingestion/services/api-key.service";
import { hasServiceRoleKey } from "@/lib/supabase/service";
import { ApiKeyManager } from "@/features/ingestion/components/api-key-manager";
import { getLocale } from "@/lib/i18n/locale";

const SAMPLE_REQUEST = `curl -X POST https://your-ebos-host/api/v1/ingest/sales \\
  -H "Authorization: Bearer ebos_sk_…" \\
  -H "Content-Type: application/json" \\
  -d '{
    "rows": [
      {
        "date": "03-Aug-2026",
        "time": "14:05",
        "channel": "Shopee",
        "branch": "Central Rama 9",
        "sales_order": "POS-1001",
        "sku": "SKU-001",
        "piece": 2,
        "rrp_price": 120.00,
        "selling_price": 107.00,
        "product_discount": 14.00,
        "coupon_discount": 20.00,
        "shipping_charge": 40.00,
        "grand_total": 220.00,
        "member_id": "M-00123",
        "customer_name": "Somchai Jaidee",
        "zip_code": "10110",
        "promotion_id": "PROMO-AUG",
        "status": "fulfilled"
      }
    ]
  }'`;

export default async function ApiPage() {
  const { data } = await requireDashboardSession();
  const [keys, locale] = await Promise.all([listApiKeys(data.companyId), getLocale()]);
  const t = locale === "th";
  const enabled = hasServiceRoleKey();

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/data-sources"
    >
      <Link
        href={"/data-sources" as never}
        className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
      >
        {t ? "← กลับไปแหล่งข้อมูล" : "← Back to data sources"}
      </Link>
      <h1 className="mb-1 mt-3 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
        {t ? "ส่งข้อมูลเข้าผ่าน API" : "Push data in via API"}
      </h1>
      <p className="mb-6 max-w-2xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
        {t
          ? "ระบบใดก็ตามที่ส่ง HTTP POST ได้ — POS, Zapier, Make, n8n หรือสคริปต์ของคุณเอง — ส่งข้อมูลเข้า EBOS ทางนี้ได้ นี่คือเหตุผลที่ยังไม่ต้องมีตัวเชื่อม POS เฉพาะยี่ห้อ ส่งซ้ำได้ปลอดภัยเพราะเลขที่คำสั่งขายที่มีอยู่แล้วจะถูกข้าม"
          : "Any system that can send an HTTP POST — a POS, Zapier, Make, n8n, or your own script — feeds EBOS through here. That is why no vendor-specific POS connector is needed yet. Retries are safe: an order_no that already exists is skipped."}
      </p>

      {!enabled && (
        <Card className="mb-6 border-[var(--color-danger)] p-4">
          <p className="text-sm font-semibold text-[var(--color-danger)]">
            {t ? "API ยังไม่เปิดใช้งาน" : "The ingest API is not enabled yet"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-muted)]">
            {t
              ? "ผู้เรียกจากภายนอกไม่มี session ผู้ใช้ ระบบจึงต้องใช้ service role key เพื่อยืนยันคีย์ API เพิ่มบรรทัด SUPABASE_SERVICE_ROLE_KEY ลงในไฟล์ .env.local โดยคัดลอกค่าจาก Supabase → Project Settings → API → service_role แล้วรีสตาร์ทเซิร์ฟเวอร์ อย่าวางค่านี้ในแชทหรือที่สาธารณะ เพราะข้ามสิทธิ์ RLS ทั้งหมด"
              : "An external caller has no user session, so verifying an API key requires the service role key. Add SUPABASE_SERVICE_ROLE_KEY to your .env.local — copy it from Supabase → Project Settings → API → service_role — then restart the server. Keep it out of chat and version control: it bypasses all RLS."}
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ApiKeyManager
          locale={locale}
          keys={keys.map((k) => ({
            id: k.id,
            name: k.name,
            keyPrefix: k.key_prefix,
            lastUsedAt: k.last_used_at,
            createdAt: k.created_at,
          }))}
        />

        <Card className="p-5">
          <h2 className="mb-1 text-sm font-semibold text-[var(--color-ink)]">
            {t ? "ตัวอย่างคำขอ" : "Example request"}
          </h2>
          <p className="mb-3 text-xs leading-relaxed text-[var(--color-ink-muted)]">
            {t
              ? "ราคาทุกช่องเป็นราคารวม VAT · ค่าระดับคำสั่งซื้อใส่เฉพาะแถวแรกของแต่ละ sales_order · ระบุสินค้าด้วย sku หรือ barcode · status รับ draft, confirmed หรือ fulfilled (ค่าเริ่มต้น confirmed) — fulfilled จะตัดสต็อกด้วย · คอลัมน์เหมือนไฟล์ต้นแบบการนำเข้าทุกประการ"
              : "All prices are inc-VAT · order-level values go on the first row of each sales_order · identify products by sku or barcode · status accepts draft, confirmed or fulfilled (default confirmed) — fulfilled also deducts stock · columns are identical to the CSV import template."}
          </p>
          <div className="overflow-x-auto rounded-[var(--radius-sm)] bg-[var(--color-sidebar)] p-3">
            <pre className="font-[var(--font-mono)] text-[11px] leading-relaxed text-white/80">{SAMPLE_REQUEST}</pre>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--color-ink-muted)]">
            {t
              ? "ตอบกลับ 200 เมื่อสำเร็จทั้งหมด, 207 เมื่อบางแถวมีปัญหา, 401 เมื่อคีย์ไม่ถูกต้อง — พร้อมจำนวน received / imported / skipped / failed"
              : "Responds 200 when everything landed, 207 when some rows need fixing, 401 for a bad key — with received / imported / skipped / failed counts."}
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
