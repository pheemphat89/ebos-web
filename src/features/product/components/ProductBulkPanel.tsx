"use client";

import { useState } from "react";
import { Download, Upload, FileDown } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/shared/Card";
import { Button } from "@/components/shared/Button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/shared/Table";
import { parseCsv } from "@/lib/csv";
import { PRODUCT_ATTRS, requiredAttrs } from "../types/product";
import type { Lang } from "@/lib/i18n";

/**
 * Bulk create: template download, CSV upload with preview, and export.
 *
 * The file is parsed in the browser and validated against PRODUCT_ATTRS
 * before anything is sent anywhere, so a mistyped header is caught while
 * the user still has the file open rather than after a round trip.
 */
export function ProductBulkPanel({ lang, categories }: { lang: Lang; categories: readonly string[] }) {
  const th = lang === "th";
  const [rows, setRows] = useState<Record<string, string>[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [category, setCategory] = useState("");

  const handleFile = (file: File | undefined) => {
    setRows(null);
    setError(null);
    setFileName(file?.name ?? null);
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsv(String(reader.result ?? ""));
      if ("error" in parsed) {
        setError(parsed.error);
        return;
      }

      const missing = requiredAttrs().filter((a) => !parsed.headers.includes(a.key));
      if (missing.length > 0) {
        const names = missing.map((m) => m.key).join(", ");
        setError(
          th
            ? `แถวหัวตารางขาดคอลัมน์ที่จำเป็น: ${names}`
            : `Header row is missing required column${missing.length === 1 ? "" : "s"}: ${names}`
        );
        return;
      }

      setRows(parsed.records);
    };
    reader.readAsText(file);
  };

  const preview = PRODUCT_ATTRS.slice(0, 6);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{th ? "นำเข้าหลายรายการ (CSV)" : "Bulk create from CSV"}</CardTitle>
          <CardDescription>
            {th
              ? "ดาวน์โหลดไฟล์ต้นแบบ กรอกข้อมูล แล้วอัปโหลดกลับ ไฟล์ต้นแบบสร้างจากรายการแอตทริบิวต์จริง จึงตรงกับระบบเสมอ"
              : "Download the template, fill it in, upload it back. The template is generated from the live attribute list, so it always matches the system."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <a href="/execution/product/template" download>
              <Button variant="outline" type="button">
                <FileDown className="h-4 w-4" />
                {th ? "ดาวน์โหลดไฟล์ต้นแบบ" : "Download template"}
              </Button>
            </a>
          </div>

          <div>
            <label
              htmlFor="product-csv"
              className="mb-1 block text-xs font-medium text-[var(--color-ink)]"
            >
              {th ? "เลือกไฟล์ CSV" : "Choose a CSV file"}
            </label>
            <input
              id="product-csv"
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="block text-sm text-[var(--color-ink-muted)] file:mr-3 file:rounded-[var(--radius-md)] file:border file:border-[var(--color-border-strong)] file:bg-[var(--color-surface)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--color-ink)]"
            />
          </div>

          {error && (
            <p className="rounded-[var(--radius-md)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
              {error}
            </p>
          )}

          {rows && (
            <>
              <p className="text-xs text-[var(--color-ink-muted)]">
                {th
                  ? `พบ ${rows.length} แถวใน ${fileName}${rows.length > 5 ? " แสดง 5 แถวแรก" : ""}`
                  : `${rows.length} row${rows.length === 1 ? "" : "s"} found in ${fileName}${rows.length > 5 ? ", showing first 5" : ""}`}
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    {preview.map((a) => (
                      <TableHead key={a.key}>{th ? a.labelTh : a.labelEn}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.slice(0, 5).map((r, i) => (
                    <TableRow key={i}>
                      {preview.map((a) => (
                        <TableCell key={a.key} className="text-xs">
                          {r[a.key] || (a.required ? (th ? "⚠ ไม่มีข้อมูล" : "⚠ missing") : "—")}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="rounded-[var(--radius-md)] bg-[var(--color-warning-subtle)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink)]">
                {th
                  ? "ตรวจไฟล์ผ่านแล้ว แต่ยังนำเข้าไม่ได้ — ตาราง products ยังไม่ถูกสร้างในฐานข้อมูล"
                  : "The file validates, but cannot be imported yet — the products table does not exist in the database."}
              </p>
              <Button type="button" disabled>
                <Upload className="h-4 w-4" />
                {th ? `นำเข้า ${rows.length} รายการ` : `Import ${rows.length} product${rows.length === 1 ? "" : "s"}`}
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{th ? "ส่งออกสินค้า" : "Export products"}</CardTitle>
          <CardDescription>
            {th ? "ส่งออกทั้งหมด หรือกรองตามหมวดหมู่" : "Export everything, or filter by category."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-2">
          <div className="min-w-[12rem] flex-1">
            <label htmlFor="export-category" className="mb-1 block text-xs font-medium text-[var(--color-ink)]">
              {th ? "หมวดหมู่" : "Category"}
            </label>
            <select
              id="export-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-sm text-[var(--color-ink)]"
            >
              <option value="">{th ? "ทุกหมวดหมู่" : "All categories"}</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <Button type="button" variant="outline" disabled>
            <Download className="h-4 w-4" />
            {th ? "ส่งออก CSV" : "Export CSV"}
          </Button>
          <p className="w-full text-xs text-[var(--color-ink-muted)]">
            {th
              ? "ปิดใช้งานจนกว่าจะมีสินค้าในฐานข้อมูล"
              : "Disabled until there are products in the database to export."}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
