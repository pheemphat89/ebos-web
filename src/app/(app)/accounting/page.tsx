import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { ComingSoonReport } from "@/components/coming-soon-report";
import { getLocale } from "@/lib/i18n/locale";

export default async function AccountingPage() {
  const { data } = await requireDashboardSession();
  const locale = await getLocale();

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/accounting"
    >
      <ComingSoonReport
        labelEn="Accounting"
        labelTh="บัญชี"
        locale={locale}
        reasonEn="Accounting needs a general ledger (chart of accounts, journal entries), which EBOS hasn't built yet. Costing (landed cost, margin per SKU) is already available under Catalog."
        reasonTh="ระบบบัญชีต้องการสมุดบัญชีแยกประเภท (ผังบัญชี รายการบันทึกบัญชี) ซึ่ง EBOS ยังไม่ได้สร้าง — ส่วนต้นทุนสินค้า (ต้นทุนรวม กำไรต่อ SKU) มีอยู่แล้วในหมวดแคตตาล็อก"
      />
    </AppShell>
  );
}
