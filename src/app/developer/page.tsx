import { AppShell } from "@/components/layouts/AppShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/shared/Card";
import { Badge } from "@/components/shared/Badge";
import { RoleSwitcher } from "@/components/shared/RoleSwitcher";
import { NAV_ITEMS } from "@/config/navigation";
import { ROLES, ROLE_LABELS, canAccessGroup } from "@/config/roles";
import { tr } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { requireGroup, getSession } from "@/lib/session";

/**
 * Developer tooling, gathered under Configuration so the controls that can
 * reshape the system sit behind a single authority (owner-only).
 */
export default async function DeveloperPage() {
  const [lang, role, session] = await Promise.all([
    getLang(),
    requireGroup("configuration"),
    getSession(),
  ]);
  const th = lang === "th";

  const env = [
    { key: "NEXT_PUBLIC_SUPABASE_URL", set: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) },
    { key: "NEXT_PUBLIC_SUPABASE_ANON_KEY", set: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) },
    { key: "SUPABASE_SERVICE_ROLE_KEY", set: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) },
    { key: "GEMINI_API_KEY", set: Boolean(process.env.GEMINI_API_KEY) },
  ];

  return (
    <AppShell title={tr("developerTools", lang)} lang={lang} role={role}>
      <Card>
        <CardHeader>
          <CardTitle>{th ? "ดูในมุมมองบทบาท" : "View as role"}</CardTitle>
          <CardDescription>
            {th
              ? "สลับบทบาทเพื่อตรวจสอบสิทธิ์การเข้าถึง — ใช้ชั่วคราวจนกว่าจะเชื่อม Supabase Auth"
              : "Switch role to check the access matrix. Temporary until Supabase Auth is wired."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
            <Badge variant={session.authenticated ? "success" : "warning"}>
              {session.authenticated
                ? th
                  ? "จากฐานข้อมูล"
                  : "From database"
                : th
                  ? "จาก cookie (ยังไม่ได้เข้าสู่ระบบ)"
                  : "From cookie (not signed in)"}
            </Badge>
            {session.email && (
              <span className="text-[var(--color-ink-muted)]">{session.email}</span>
            )}
          </div>

          {session.authenticated ? (
            <p className="rounded-[var(--radius-md)] bg-[var(--color-success-subtle)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink)]">
              {th
                ? "บทบาทมาจากตาราง user_roles ตามบัญชีที่เข้าสู่ระบบ ผู้ใช้แก้เองไม่ได้ การสลับบทบาทด้านล่างจึงไม่มีผล"
                : "Role comes from the user_roles table for the signed-in account and cannot be forged by the client. The switcher below has no effect while signed in."}
            </p>
          ) : (
            <>
              <RoleSwitcher current={role} lang={lang} />
              <p className="mt-3 rounded-[var(--radius-md)] bg-[var(--color-warning-subtle)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink)]">
                {th
                  ? "⚠ ยังไม่ได้เข้าสู่ระบบ บทบาทจึงมาจาก cookie ซึ่งผู้ใช้แก้ได้ — เป็นเพียงการซ่อน UI ไม่ใช่ระบบความปลอดภัย รัน schema-auth.sql แล้วเข้าสู่ระบบเพื่อใช้สิทธิ์จริง"
                  : "⚠ Not signed in, so the role comes from a client-writable cookie. This gates the UI only — it is not security. Run schema-auth.sql and sign in to use real authority."}
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{th ? "ตัวแปรสภาพแวดล้อม" : "Environment"}</CardTitle>
            <CardDescription>
              {th ? "แสดงเฉพาะว่าตั้งค่าแล้วหรือไม่ ไม่แสดงค่า" : "Shows only whether a value is set, never the value."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {env.map((e) => (
              <div key={e.key} className="flex items-center justify-between gap-2">
                <code className="text-[11px] text-[var(--color-ink-muted)]">{e.key}</code>
                <Badge variant={e.set ? "success" : "warning"}>
                  {e.set ? (th ? "ตั้งค่าแล้ว" : "Set") : th ? "ยังไม่ตั้งค่า" : "Missing"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{th ? "ตารางสิทธิ์" : "Access matrix"}</CardTitle>
            <CardDescription>
              {th ? "จาก config/roles.ts" : "From config/roles.ts"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-[var(--color-ink-subtle)]">
                    <th className="py-1 text-left font-medium">{th ? "กลุ่ม" : "Group"}</th>
                    {ROLES.map((r) => (
                      <th key={r} className="px-2 py-1 text-center font-medium">
                        {ROLE_LABELS[r][lang]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...new Set(NAV_ITEMS.map((i) => i.group))].map((g) => (
                    <tr key={g} className="border-t border-[var(--color-border)]">
                      <td className="py-1.5">{tr(g, lang)}</td>
                      {ROLES.map((r) => (
                        <td key={r} className="px-2 py-1.5 text-center">
                          {canAccessGroup(r, g) ? (
                            <span className="text-[var(--color-success)]">✓</span>
                          ) : (
                            <span className="text-[var(--color-ink-subtle)]">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
