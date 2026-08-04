import { AppShell } from "@/components/layouts/AppShell";
import { ModuleStub } from "@/components/shared/ModuleStub";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/shared/Card";
import { NAV_ITEMS } from "@/config/navigation";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export default async function DashboardPage() {
  const lang = await getLang();
  const th = lang === "th";
  const today = new Intl.DateTimeFormat(th ? "th-TH" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  return (
    <AppShell title={tr("dashboard", lang)} subtitle={today} lang={lang}>
      <div>
        <h2 className="text-lg font-semibold text-[var(--color-ink)]">
          {th ? "ยินดีต้อนรับสู่ EBOS" : "Welcome to EBOS"}
        </h2>
        <p className="mt-0.5 text-sm text-[var(--color-ink-muted)]">
          {th
            ? "ระบบปฏิบัติการธุรกิจสำหรับ SME — ต้นทุน ราคา ยอดขาย วิเคราะห์ และพยากรณ์ในที่เดียว"
            : "Business operating system for SMEs — costing, pricing, sales, analytics and forecasting in one place."}
        </p>
      </div>

      <ModuleStub
        lang={lang}
        needsEn="No database is connected yet. Supabase credentials are set, but the tables in Document/04_DATABASE_DESIGN.md still need creating. Until then no KPI is shown — a dashboard displaying invented figures is worse than one displaying none."
        needsTh="ยังไม่ได้เชื่อมต่อฐานข้อมูล ตั้งค่า Supabase แล้วแต่ยังไม่ได้สร้างตารางตาม Document/04_DATABASE_DESIGN.md จึงยังไม่แสดงตัวเลขใด ๆ เพราะแดชบอร์ดที่แสดงตัวเลขสมมติแย่กว่าการไม่แสดงเลย"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>{th ? "สถาปัตยกรรม" : "Architecture"}</CardTitle>
            <CardDescription>Document/03_PROJECT_STRUCTURE.md</CardDescription>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            {th
              ? "แยกตามฟีเจอร์ แต่ละฟีเจอร์มี components/ services/ calculations/ types/ และ data/ ของตัวเอง การคำนวณทางธุรกิจอยู่ใน calculations/ เป็นฟังก์ชันบริสุทธิ์ ไม่อยู่ในคอมโพเนนต์"
              : "Feature-first. Each feature owns its components/, services/, calculations/, types/ and data/. Business maths lives in calculations/ as pure functions, never inside a component."}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{th ? "โมดูล" : "Modules"}</CardTitle>
            <CardDescription>
              {th ? `${NAV_ITEMS.length} เส้นทางในเมนู` : `${NAV_ITEMS.length} routes registered`}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            {th
              ? "เมนูสร้างจาก src/config/navigation.ts การเพิ่มโมดูลจึงเป็นการแก้ข้อมูล ไม่ใช่แก้คอมโพเนนต์"
              : "The sidebar renders from src/config/navigation.ts, so adding a module is a data change rather than a component edit."}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{th ? "ขั้นตอนถัดไป" : "Next step"}</CardTitle>
            <CardDescription>{th ? "สิ่งที่ปลดล็อกตัวเลขจริง" : "What unblocks real numbers"}</CardDescription>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            {th
              ? "สร้างตารางตาม Document/04_DATABASE_DESIGN.md แล้วเริ่มที่ Product Master เพราะต้นทุน ราคา การขาย และการวิเคราะห์ทั้งหมดขึ้นกับสินค้า"
              : "Create the tables in Document/04_DATABASE_DESIGN.md, then start with Product Master — costs, pricing, sales and analytics all depend on it."}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
