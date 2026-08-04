import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ALL_MODULE_IDS } from "@/domain/plans/labels";
import { getDictionary, getLocale } from "@/lib/i18n/locale";
import type { ModuleId } from "@/domain/plans/plan.types";
import type { Dictionary } from "@/lib/i18n/dictionary";

function isModuleId(id: string): id is ModuleId {
  return (ALL_MODULE_IDS as readonly string[]).includes(id);
}

const MODULE_NAV_KEY: Record<ModuleId, keyof Dictionary["nav"]> = {
  sales: "sales",
  purchase: "purchasing",
  inventory: "inventory",
  forecast: "forecast",
  marketing: "marketing",
  crm: "crm",
  cs_chat: "csChat",
  operations: "operations",
  hr: "hr",
};

export default async function ModulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isModuleId(id)) notFound();

  const { data } = await requireDashboardSession();
  const mod = data.modules.find((m) => m.id === id);
  if (!mod) notFound();

  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  const t = locale === "th";
  const label = dict.nav[MODULE_NAV_KEY[id]];

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref={`/modules/${id}`}
    >
      <Link href="/dashboard" className="text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]">
        ← {t ? "กลับไปแดชบอร์ด" : "Back to dashboard"}
      </Link>

      <div className="mb-8 mt-3 flex items-center gap-3">
        <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">{label}</h1>
        {!mod.unlocked && <Badge variant="warning">{mod.unlocksOnPlan?.toUpperCase()} PLAN</Badge>}
      </div>

      {mod.unlocked ? (
        <Card className="p-6">
          <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
            {t
              ? `${label} ปลดล็อกในแพ็กเกจของคุณแล้ว แต่การกรอกข้อมูลและขั้นตอนการทำงานยังไม่ถูกสร้าง — นี่เป็นแบบร่างเริ่มต้น`
              : `${label} is unlocked on your plan, but its data entry and workflows haven't been built yet — this is a 1st-draft scaffold.`}
          </p>
        </Card>
      ) : (
        <Card className="p-6">
          <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
            {t ? `${label} รวมอยู่ในแพ็กเกจ ${mod.unlocksOnPlan}` : `${label} is included in the ${mod.unlocksOnPlan} plan.`}{" "}
            <Link href={"/settings#plan" as never} className="font-semibold text-[var(--color-warning)] hover:underline">
              {t ? "เปลี่ยนแพ็กเกจในหน้าตั้งค่า →" : "Change plan in Settings →"}
            </Link>
          </p>
        </Card>
      )}
    </AppShell>
  );
}
