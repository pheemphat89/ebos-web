import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { CsvImportPanel } from "@/components/csv-import-panel";
import { importSalesRecordsAction } from "@/features/ingestion/actions/ingestion.actions";
import { getLocale } from "@/lib/i18n/locale";

export default async function ImportSalesPage() {
  const { data } = await requireDashboardSession();
  const locale = await getLocale();
  const t = locale === "th";

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/sales"
    >
      <Link href={"/sales" as never} className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        {t ? "← กลับไปหน้าการขาย" : "← Back to sales"}
      </Link>
      <h1 className="mb-2 mt-3 font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
        {t ? "นำเข้าบันทึกการขาย" : "Import sales records"}
      </h1>
      <ul className="mb-6 max-w-2xl list-disc space-y-1 pl-5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
        <li>
          {t
            ? "หนึ่งแถวต่อหนึ่งรายการสินค้า แถวที่มี sales_order เดียวกันจะรวมเป็นคำสั่งขายเดียว"
            : "One row per line item; rows sharing a sales_order become one order."}
        </li>
        <li>
          {t
            ? "ค่าระดับคำสั่งซื้อ (ส่วนลดคูปอง/แพลตฟอร์ม/สมาชิก/แต้ม, ค่าจัดส่ง, grand_total, ข้อมูลลูกค้า) ใส่เฉพาะแถวแรกของคำสั่งซื้อ แถวถัดไปเว้นว่าง"
            : "Order-level values (coupon/platform/member/point discount, shipping, grand_total, customer) go on the FIRST row of each order only — leave them blank on the rest."}
        </li>
        <li>
          {t
            ? "ราคาทุกช่องเป็นราคารวม VAT แล้ว ระบบจะคำนวณยอดไม่รวม VAT ให้เอง"
            : "All prices are inc-VAT (what the customer pays). HIVE derives the ex-VAT figure itself."}
        </li>
        <li>
          {t
            ? "วันที่รับรูปแบบ DD-MMM-YYYY (01-Aug-2026) หรือ YYYY-MM-DD · เวลา HH:MM · ระบุสินค้าด้วย sku หรือ barcode ก็ได้"
            : "Dates accept DD-MMM-YYYY (01-Aug-2026) or YYYY-MM-DD · time HH:MM · identify products by sku or barcode."}
        </li>
        <li>
          {t
            ? "model_name, product_name, category, division รับไว้เพื่อให้ไฟล์จาก POS ใช้ได้เลย แต่ข้อมูลหลักของสินค้าจะอ่านจากหน้าสินค้าเสมอ ไม่ถูกเขียนทับจากไฟล์ขาย"
            : "model_name, product_name, category and division are accepted so POS exports drop in unchanged, but product master data is always read from Products — a sales feed never overwrites it."}
        </li>
        <li>
          {t
            ? "grand_total จะถูกตรวจทานกับยอดที่คำนวณได้ หากไม่ตรงกันเกินค่าปัดเศษ ระบบจะแจ้งเตือนแต่ยังนำเข้าให้"
            : "grand_total is reconciled against the computed total; a mismatch beyond rounding is flagged but still imported."}
        </li>
        <li>
          {t
            ? "sales_order ที่มีอยู่แล้วจะถูกข้าม ทำให้นำเข้าซ้ำได้อย่างปลอดภัย · status รับ draft, confirmed หรือ fulfilled (ค่าเริ่มต้น confirmed) — fulfilled จะตัดสต็อกด้วย"
            : "An existing sales_order is skipped, so re-importing is safe · status accepts draft, confirmed or fulfilled (default confirmed) — fulfilled also deducts stock."}
        </li>
      </ul>
      <CsvImportPanel
        locale={locale}
        title={t ? "นำเข้าบันทึกการขายจาก CSV" : "Import sales records from CSV"}
        description={t ? "ดาวน์โหลดไฟล์ต้นแบบเพื่อดูรูปแบบที่ถูกต้อง" : "Download the template to see the exact expected shape."}
        columns={[
          { key: "date", label: t ? "วันที่" : "Date", required: true },
          { key: "time", label: t ? "เวลา" : "Time" },
          { key: "day", label: t ? "วัน" : "Day" },
          { key: "channel", label: t ? "ช่องทาง" : "Channel" },
          { key: "branch", label: t ? "สาขา" : "Branch" },
          { key: "sales_order", label: t ? "เลขที่คำสั่งขาย" : "Sales order" },
          { key: "sku", label: "SKU" },
          { key: "barcode", label: t ? "บาร์โค้ด" : "Barcode" },
          { key: "model_name", label: t ? "ชื่อรุ่น" : "Model name" },
          { key: "product_name", label: t ? "ชื่อสินค้า" : "Product name" },
          { key: "category", label: t ? "หมวดหมู่" : "Category" },
          { key: "division", label: t ? "แผนก" : "Division" },
          { key: "piece", label: t ? "จำนวน" : "Piece", required: true },
          { key: "rrp_price", label: t ? "ราคาปกติ" : "RRP price" },
          { key: "selling_price", label: t ? "ราคาขาย" : "Selling price", required: true },
          { key: "product_discount", label: t ? "ส่วนลดสินค้า" : "Product discount" },
          { key: "coupon_discount", label: t ? "ส่วนลดคูปอง" : "Coupon discount" },
          { key: "platform_discount", label: t ? "ส่วนลดแพลตฟอร์ม" : "Platform discount" },
          { key: "member_discount", label: t ? "ส่วนลดสมาชิก" : "Member discount" },
          { key: "point_discount", label: t ? "ส่วนลดแต้ม" : "Point discount" },
          { key: "shipping_charge", label: t ? "ค่าจัดส่ง" : "Shipping charge" },
          { key: "grand_total", label: t ? "ยอดรวม" : "Grand total" },
          { key: "point_redeem", label: t ? "แต้มที่ใช้" : "Point redeem" },
          { key: "member_id", label: t ? "รหัสสมาชิก" : "Member ID" },
          { key: "customer_name", label: t ? "ชื่อลูกค้า" : "Customer name" },
          { key: "customer_phone_number", label: t ? "เบอร์โทร" : "Phone" },
          { key: "customer_shipping_address", label: t ? "ที่อยู่จัดส่ง" : "Shipping address" },
          { key: "zip_code", label: t ? "รหัสไปรษณีย์" : "ZIP code" },
          { key: "customer_billing_address", label: t ? "ที่อยู่ใบกำกับ" : "Billing address" },
          { key: "customer_tax_id", label: t ? "เลขผู้เสียภาษี" : "Tax ID" },
          { key: "customer_branch_id", label: t ? "รหัสสาขาลูกค้า" : "Customer branch ID" },
          { key: "promotion_id", label: t ? "รหัสโปรโมชัน" : "Promotion ID" },
          { key: "status", label: t ? "สถานะ" : "Status" },
        ]}
        action={importSalesRecordsAction}
        templateHref="/sales/import/template"
      />
    </AppShell>
  );
}
