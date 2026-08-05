import Link from "next/link";
import type { DataReadiness } from "@/database/services/query";
import type { Lang } from "@/lib/i18n";

/**
 * Says why a screen has no data.
 *
 * Without this, "the migrations have not been run", "you are not signed
 * in" and "the business genuinely sold nothing" all render as the same
 * page of zeroes — and a dashboard that confidently reports zero revenue
 * is worse than one that admits it cannot see.
 */
export function DataNotice({
  readiness,
  message,
  lang,
}: {
  readiness: DataReadiness;
  message: string | null;
  lang: Lang;
}) {
  if (readiness === "ok") return null;
  const th = lang === "th";

  if (readiness === "no-session") {
    return (
      <Box tone="warning">
        <strong>{th ? "ยังไม่ได้เข้าสู่ระบบ" : "Not signed in."}</strong>{" "}
        {th
          ? "Row-Level Security จะไม่คืนข้อมูลใดๆ ให้ผู้ที่ยังไม่เข้าสู่ระบบ ตัวเลขทั้งหมดด้านล่างจึงว่าง ไม่ใช่เป็นศูนย์"
          : "Row-Level Security returns nothing to an anonymous caller, so the figures below are absent, not zero."}{" "}
        <Link href="/login" className="underline font-medium">
          {th ? "เข้าสู่ระบบ" : "Sign in"}
        </Link>
      </Box>
    );
  }

  if (readiness === "no-schema") {
    return (
      <Box tone="warning">
        <strong>{th ? "ยังไม่ได้สร้างตารางในฐานข้อมูล" : "The database schema has not been created yet."}</strong>{" "}
        {th
          ? "เปิด Supabase SQL Editor แล้วรันไฟล์ตามลำดับ: schema-00-reset.sql, schema-01-core.sql, schema-02-seed-reference.sql, schema-03-seed-transactions.sql"
          : "Open the Supabase SQL Editor and run, in order: schema-00-reset.sql, schema-01-core.sql, schema-02-seed-reference.sql, schema-03-seed-transactions.sql."}
        {message && <span className="block mt-1 opacity-70 font-mono text-[11px]">{message}</span>}
      </Box>
    );
  }

  return (
    <Box tone="danger">
      <strong>{th ? "อ่านข้อมูลไม่สำเร็จ" : "Could not read the data."}</strong>
      {message && <span className="block mt-1 opacity-80 font-mono text-[11px]">{message}</span>}
    </Box>
  );
}

function Box({ tone, children }: { tone: "warning" | "danger"; children: React.ReactNode }) {
  const style =
    tone === "warning"
      ? { backgroundColor: "#fffbeb", borderColor: "#fcd34d", color: "#92400e" }
      : { backgroundColor: "#fef2f2", borderColor: "#fca5a5", color: "#991b1b" };
  return (
    <div className="rounded-xl border px-4 py-3 text-xs leading-relaxed" style={style}>
      {children}
    </div>
  );
}
