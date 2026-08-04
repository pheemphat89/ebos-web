import Link from "next/link";
import { requireDashboardSession } from "@/features/dashboard/services/require-session";
import { AppShell } from "@/features/dashboard/components/app-shell";
import { listSuppliers } from "@/features/suppliers/services/supplier.repository";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { formatDurationSince } from "@/lib/format";
import { getLocale } from "@/lib/i18n/locale";

interface SuppliersPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SuppliersPage({ searchParams }: SuppliersPageProps) {
  const { q } = await searchParams;
  const { data } = await requireDashboardSession();
  const [suppliers, locale] = await Promise.all([listSuppliers(data.companyId, { search: q }), getLocale()]);
  const t = locale === "th";

  return (
    <AppShell
      modules={data.modules}
      companyName={data.companyName}
      planName={data.planName}
      userInitial={data.companyName[0] ?? "?"}
      activeHref="/suppliers"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-display)] text-xl font-semibold text-[var(--color-ink)]">
            {t ? "ซัพพลายเออร์" : "Suppliers"}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            {t ? `ซัพพลายเออร์ ${suppliers.length} ราย — ผู้ขายที่คุณจัดซื้อด้วย` : `${suppliers.length} supplier${suppliers.length === 1 ? "" : "s"} — vendors you purchase from.`}
          </p>
        </div>
        <div className="flex gap-2">
          {/* Plain <a>: this is a file download from a route handler, not a page navigation. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/suppliers/export" className={buttonVariants({ variant: "outline" })}>
            {t ? "ส่งออก CSV" : "Export CSV"}
          </a>
          <Link href={"/suppliers/import" as never} className={buttonVariants({ variant: "outline" })}>
            {t ? "นำเข้า CSV" : "Import CSV"}
          </Link>
          <Link href={"/suppliers/new" as never} className={buttonVariants({ variant: "brand" })}>
            {t ? "+ ซัพพลายเออร์ใหม่" : "+ New supplier"}
          </Link>
        </div>
      </div>

      <form method="get" action="/suppliers" className="mb-4 flex max-w-sm gap-2">
        <Input name="q" defaultValue={q ?? ""} placeholder={t ? "ค้นหาตามชื่อ…" : "Search by name…"} />
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          {t ? "ค้นหา" : "Search"}
        </button>
      </form>

      {suppliers.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-ink-muted)]">
          {q
            ? t
              ? `ไม่พบซัพพลายเออร์ที่ตรงกับ “${q}”`
              : `No suppliers match "${q}".`
            : t
              ? "ยังไม่มีซัพพลายเออร์ — สร้างรายแรกของคุณ"
              : "No suppliers yet — create your first one."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t ? "รหัส" : "Code"}</TableHead>
              <TableHead>{t ? "ชื่อ" : "Name"}</TableHead>
              <TableHead>{t ? "ผู้ติดต่อ" : "Contact"}</TableHead>
              <TableHead>{t ? "อีเมล" : "Email"}</TableHead>
              <TableHead>{t ? "โทรศัพท์" : "Phone"}</TableHead>
              <TableHead>{t ? "วันที่ลงทะเบียน" : "Registered"}</TableHead>
              <TableHead>{t ? "ระยะเวลา" : "Duration"}</TableHead>
              <TableHead>{t ? "สถานะ" : "Status"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {suppliers.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-[var(--font-mono)] text-xs">{s.code ?? "—"}</TableCell>
                <TableCell>
                  <Link
                    href={`/suppliers/${s.id}` as never}
                    className="font-medium hover:text-[var(--color-warning)] hover:underline"
                  >
                    {s.name}
                  </Link>
                </TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{s.contact_name ?? "—"}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{s.email ?? "—"}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{s.phone ?? "—"}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">{s.register_date}</TableCell>
                <TableCell className="text-[var(--color-ink-muted)]">
                  {formatDurationSince(s.register_date)}
                </TableCell>
                <TableCell>
                  <Badge variant={s.status === "active" ? "success" : "neutral"}>
                    {t ? (s.status === "active" ? "ใช้งาน" : "เก็บถาวร") : s.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </AppShell>
  );
}
