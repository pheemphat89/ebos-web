import type { DataReadiness } from "@/database/services/query";
import type { Lang } from "./i18n";

/**
 * Why a write control is switched off, in one short sentence.
 *
 * Lives in its own module so both Server and Client Components can use it
 * — DataNotice is a Server Component, and importing it into a client
 * bundle to reach a string constant would drag the whole component along.
 *
 * The banner at the top of a page explains the situation once. A control
 * halfway down the page still has to answer for itself: someone who
 * clicks a dead button is not going to scroll up and re-read a notice
 * they have already dismissed as decoration.
 */
export function readinessReason(readiness: DataReadiness, lang: Lang): string | undefined {
  if (readiness === "ok") return undefined;
  const th = lang === "th";

  switch (readiness) {
    case "no-session":
      return th
        ? "ต้องเข้าสู่ระบบก่อนจึงจะบันทึกข้อมูลได้"
        : "Sign in first — saving requires a signed-in account.";
    case "no-schema":
      return th
        ? "ยังไม่ได้สร้างตารางในฐานข้อมูล — รันไฟล์ schema-00 ถึง schema-03 ใน Supabase SQL Editor ก่อน"
        : "The database tables do not exist yet — run schema-00 through schema-03 in the Supabase SQL Editor.";
    default:
      return th ? "อ่านข้อมูลไม่สำเร็จ จึงยังบันทึกไม่ได้" : "Cannot read the data, so saving is blocked.";
  }
}
