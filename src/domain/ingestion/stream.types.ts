/**
 * Domain layer: the Execution ingestion taxonomy — what data streams in,
 * and by which method. Pure types + static catalog, zero I/O.
 *
 * Mirrors the `stream` / `method` CHECK constraints in schema-ingestion.sql
 * and the duplicated unions in src/lib/supabase/database.types.ts.
 */

export type ExecutionStream =
  | "sales_record"
  | "purchasing"
  | "inventory_adjustment"
  | "online_ad"
  | "social_media"
  | "customer_service";

export type InputMethod = "manual" | "csv" | "google_sheet" | "api" | "pos" | "meta" | "line";

/**
 * Whether a method actually works today.
 *
 * - `live`     — built and usable right now.
 * - `needs_key` — built, but dormant until the operator supplies a
 *                credential we cannot obtain for them (a POS vendor token,
 *                a Meta access token, a LINE channel secret).
 *
 * There is deliberately no "coming soon" that overstates readiness: a
 * method is either usable or explicitly waiting on the operator.
 */
export type MethodAvailability = "live" | "needs_key";

export interface MethodDef {
  method: InputMethod;
  labelEn: string;
  labelTh: string;
  availability: MethodAvailability;
  /** Where the user goes to use it — an import page, a connector form, or docs. */
  href?: string;
  /** Shown when availability is `needs_key`: what exactly the operator must provide. */
  requiresEn?: string;
  requiresTh?: string;
}

export interface StreamDef {
  stream: ExecutionStream;
  labelEn: string;
  labelTh: string;
  descriptionEn: string;
  descriptionTh: string;
  methods: MethodDef[];
}

const CSV_UPLOAD = (href: string): MethodDef => ({
  method: "csv",
  labelEn: "Excel / CSV upload",
  labelTh: "อัปโหลด Excel / CSV",
  availability: "live",
  href,
});

const API_INGEST: MethodDef = {
  method: "api",
  labelEn: "API",
  labelTh: "API",
  availability: "live",
  href: "/data-sources/api",
};

export const STREAM_CATALOG: readonly StreamDef[] = [
  {
    stream: "sales_record",
    labelEn: "Sales record",
    labelTh: "บันทึกการขาย",
    descriptionEn: "Every sale, by product, with ex-VAT unit price.",
    descriptionTh: "ทุกการขาย แยกตามสินค้า พร้อมราคาต่อหน่วยไม่รวม VAT",
    methods: [
      { method: "manual", labelEn: "Manual entry", labelTh: "กรอกเอง", availability: "live", href: "/sales/new" },
      CSV_UPLOAD("/sales/import"),
      {
        method: "google_sheet",
        labelEn: "Google Sheet",
        labelTh: "Google Sheet",
        availability: "live",
        href: "/data-sources/sheets",
      },
      API_INGEST,
      {
        method: "pos",
        labelEn: "POS",
        labelTh: "ระบบ POS",
        availability: "needs_key",
        requiresEn: "Your POS vendor's API key. Any POS that can send a webhook works through the API method above today.",
        requiresTh: "API key ของผู้ให้บริการ POS ของคุณ — POS ที่ส่ง webhook ได้ ใช้ผ่านวิธี API ด้านบนได้ทันที",
      },
    ],
  },
  {
    stream: "purchasing",
    labelEn: "Purchasing",
    labelTh: "การจัดซื้อ",
    descriptionEn: "Purchase orders and goods received, which drive stock in and landed cost.",
    descriptionTh: "ใบสั่งซื้อและการรับสินค้า ซึ่งกำหนดสต็อกเข้าและต้นทุนรวม",
    methods: [
      { method: "manual", labelEn: "Manual entry", labelTh: "กรอกเอง", availability: "live", href: "/purchasing/new" },
      CSV_UPLOAD("/purchasing/import"),
      API_INGEST,
    ],
  },
  {
    stream: "inventory_adjustment",
    labelEn: "Inventory adjustment",
    labelTh: "ปรับปรุงสต็อก",
    descriptionEn: "Stock counts, shrinkage and corrections against the movement ledger.",
    descriptionTh: "การนับสต็อก ของสูญหาย และการแก้ไข เทียบกับบัญชีการเคลื่อนไหว",
    methods: [
      { method: "manual", labelEn: "Manual entry", labelTh: "กรอกเอง", availability: "live", href: "/inventory" },
      CSV_UPLOAD("/inventory/import"),
      API_INGEST,
    ],
  },
  {
    stream: "online_ad",
    labelEn: "Online ad",
    labelTh: "โฆษณาออนไลน์",
    descriptionEn: "Ad spend and attributed revenue per campaign, which drive ROAS.",
    descriptionTh: "ค่าโฆษณาและรายได้ที่อ้างอิงต่อแคมเปญ ซึ่งใช้คำนวณ ROAS",
    methods: [
      { method: "manual", labelEn: "Manual entry", labelTh: "กรอกเอง", availability: "live", href: "/marketing/new" },
      CSV_UPLOAD("/marketing/import"),
      API_INGEST,
      {
        method: "meta",
        labelEn: "Meta Ads",
        labelTh: "Meta Ads",
        availability: "needs_key",
        requiresEn:
          "A Meta app with ads_read permission and an ad account access token. Meta requires App Review before this works on a live ad account.",
        requiresTh:
          "แอป Meta ที่มีสิทธิ์ ads_read และ access token ของบัญชีโฆษณา — Meta ต้องผ่าน App Review ก่อนใช้กับบัญชีจริง",
      },
      {
        method: "line",
        labelEn: "LINE Ads",
        labelTh: "LINE Ads",
        availability: "needs_key",
        requiresEn: "A LINE Ads Platform account and API credentials.",
        requiresTh: "บัญชี LINE Ads Platform และข้อมูลรับรอง API",
      },
    ],
  },
  {
    stream: "social_media",
    labelEn: "Social media",
    labelTh: "โซเชียลมีเดีย",
    descriptionEn: "Organic post reach and engagement — the input for Content Performance.",
    descriptionTh: "การเข้าถึงและการมีส่วนร่วมของโพสต์ — ข้อมูลสำหรับรายงานประสิทธิภาพคอนเทนต์",
    methods: [
      CSV_UPLOAD("/data-sources/api"),
      API_INGEST,
      {
        method: "meta",
        labelEn: "Meta (Facebook / Instagram)",
        labelTh: "Meta (Facebook / Instagram)",
        availability: "needs_key",
        requiresEn: "A Meta app with pages_read_engagement and a Page access token.",
        requiresTh: "แอป Meta ที่มีสิทธิ์ pages_read_engagement และ Page access token",
      },
      {
        method: "line",
        labelEn: "LINE Official Account",
        labelTh: "LINE Official Account",
        availability: "needs_key",
        requiresEn: "A LINE Official Account with the Messaging API channel enabled.",
        requiresTh: "LINE Official Account ที่เปิดใช้ Messaging API channel",
      },
    ],
  },
  {
    stream: "customer_service",
    labelEn: "Customer service",
    labelTh: "บริการลูกค้า",
    descriptionEn: "Conversations and resolution times — the input for the Customer Service report.",
    descriptionTh: "บทสนทนาและเวลาในการแก้ปัญหา — ข้อมูลสำหรับรายงานบริการลูกค้า",
    methods: [
      API_INGEST,
      {
        method: "line",
        labelEn: "LINE chat",
        labelTh: "แชท LINE",
        availability: "needs_key",
        requiresEn: "A LINE Messaging API channel secret and access token, with the webhook pointed at EBOS.",
        requiresTh: "channel secret และ access token ของ LINE Messaging API พร้อมตั้ง webhook มาที่ EBOS",
      },
      {
        method: "meta",
        labelEn: "Messenger / Instagram DM",
        labelTh: "Messenger / Instagram DM",
        availability: "needs_key",
        requiresEn: "A Meta app with pages_messaging permission and a Page access token.",
        requiresTh: "แอป Meta ที่มีสิทธิ์ pages_messaging และ Page access token",
      },
    ],
  },
];

export function getStream(stream: ExecutionStream): StreamDef | undefined {
  return STREAM_CATALOG.find((s) => s.stream === stream);
}
