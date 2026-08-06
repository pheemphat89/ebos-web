"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/shared/Card";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { type Lang } from "@/lib/i18n";
import type {
  ProductRow,
  SupplierRow,
  LookupRow,
} from "@/database/types/database.types";

type Tab = "products" | "suppliers" | "categories" | "units";

interface Props {
  lang: Lang;
  products: ProductRow[];
  suppliers: SupplierRow[];
  categories: LookupRow[];
  units: LookupRow[];
}

export default function DataSetupTabs({ lang, products, suppliers, categories, units }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("products");
  const [search, setSearch] = useState("");

  const th = lang === "th";

  const tabs: { id: Tab; label_en: string; label_th: string; count: number }[] = [
    { id: "products", label_en: "Products", label_th: "สินค้า", count: products.length },
    { id: "suppliers", label_en: "Suppliers", label_th: "ซัพพลายเออร์", count: suppliers.length },
    { id: "categories", label_en: "Categories", label_th: "หมวดหมู่", count: categories.length },
    { id: "units", label_en: "Units", label_th: "หน่วยนับ", count: units.length },
  ];

  const filteredProducts = products.filter(
    (p) =>
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.product_name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.code.toLowerCase().includes(search.toLowerCase()) ||
      s.name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredCategories = categories.filter(
    (c) =>
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.name_en.toLowerCase().includes(search.toLowerCase()) ||
      c.name_th.toLowerCase().includes(search.toLowerCase())
  );

  const filteredUnits = units.filter(
    (u) =>
      u.code.toLowerCase().includes(search.toLowerCase()) ||
      u.name_en.toLowerCase().includes(search.toLowerCase()) ||
      u.name_th.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-[var(--radius-md)] transition-colors ${
              activeTab === tab.id
                ? "bg-[var(--color-primary)] text-white"
                : "text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-secondary)]"
            }`}
          >
            {th ? tab.label_th : tab.label_en}
            <Badge className="ml-2" variant="info">
              {tab.count}
            </Badge>
          </button>
        ))}
      </div>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          placeholder={th ? "ค้นหา..." : "Search..."}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-3 py-2 rounded-[var(--radius-md)] border border-[var(--color-border)] text-sm"
        />
        <Button variant="primary">{th ? "+ เพิ่มใหม่" : "+ Add"}</Button>
      </div>

      {/* Products Tab */}
      {activeTab === "products" && (
        <Card>
          <CardHeader>
            <CardTitle>{th ? "สินค้า" : "Products"}</CardTitle>
            <CardDescription>
              {th
                ? "จัดการรายการสินค้า SKU และราคา"
                : "Manage products, SKU, and pricing"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-ink-muted)]">
                    <th className="py-2 px-2">SKU</th>
                    <th className="py-2 px-2">{th ? "ชื่อสินค้า" : "Product Name"}</th>
                    <th className="py-2 px-2">{th ? "หมวดหมู่" : "Category"}</th>
                    <th className="py-2 px-2">{th ? "ราคาขาย" : "RRP"}</th>
                    <th className="py-2 px-2">{th ? "ราคาต้นทุน" : "Cost"}</th>
                    <th className="py-2 px-2">{th ? "สถานะ" : "Status"}</th>
                    <th className="py-2 px-2">{th ? "จัดการ" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map((p) => (
                      <tr
                        key={p.id}
                        className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-secondary)]"
                      >
                        <td className="py-3 px-2 font-mono text-xs">{p.sku}</td>
                        <td className="py-3 px-2">{p.product_name}</td>
                        <td className="py-3 px-2 text-[var(--color-ink-muted)]">{p.description || "—"}</td>
                        <td className="py-3 px-2 text-right">
                          {new Intl.NumberFormat(lang === "th" ? "th-TH" : "en-US").format(
                            p.rrp_price_incvat
                          )}
                        </td>
                        <td className="py-3 px-2 text-right">
                          {new Intl.NumberFormat(lang === "th" ? "th-TH" : "en-US").format(
                            p.standard_cost_exvat
                          )}
                        </td>
                        <td className="py-3 px-2">
                          <Badge variant={p.status === "active" ? "success" : "warning"}>
                            {p.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <button className="text-[var(--color-primary)] hover:underline text-xs">
                            {th ? "แก้ไข" : "Edit"}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[var(--color-ink-muted)]">
                        {th ? "ไม่มีข้อมูล" : "No records found"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Suppliers Tab */}
      {activeTab === "suppliers" && (
        <Card>
          <CardHeader>
            <CardTitle>{th ? "ซัพพลายเออร์" : "Suppliers"}</CardTitle>
            <CardDescription>
              {th ? "จัดการข้อมูลผู้จัดจำหน่าย" : "Manage supplier information"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-ink-muted)]">
                    <th className="py-2 px-2">{th ? "รหัส" : "Code"}</th>
                    <th className="py-2 px-2">{th ? "ชื่อ" : "Name"}</th>
                    <th className="py-2 px-2">{th ? "ติดต่อ" : "Contact"}</th>
                    <th className="py-2 px-2">{th ? "โทรศัพท์" : "Phone"}</th>
                    <th className="py-2 px-2">{th ? "เงื่อนไขชำระ" : "Terms (days)"}</th>
                    <th className="py-2 px-2">{th ? "สถานะ" : "Status"}</th>
                    <th className="py-2 px-2">{th ? "จัดการ" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSuppliers.length > 0 ? (
                    filteredSuppliers.map((s) => (
                      <tr
                        key={s.id}
                        className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-secondary)]"
                      >
                        <td className="py-3 px-2 font-mono text-xs">{s.code}</td>
                        <td className="py-3 px-2">{s.name}</td>
                        <td className="py-3 px-2 text-[var(--color-ink-muted)]">{s.contact_name || "—"}</td>
                        <td className="py-3 px-2 text-[var(--color-ink-muted)]">{s.phone || "—"}</td>
                        <td className="py-3 px-2 text-center">{s.payment_terms_days}</td>
                        <td className="py-3 px-2">
                          <Badge variant={s.status === "active" ? "success" : "warning"}>
                            {s.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <button className="text-[var(--color-primary)] hover:underline text-xs">
                            {th ? "แก้ไข" : "Edit"}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[var(--color-ink-muted)]">
                        {th ? "ไม่มีข้อมูล" : "No records found"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Categories Tab */}
      {activeTab === "categories" && (
        <Card>
          <CardHeader>
            <CardTitle>{th ? "หมวดหมู่" : "Categories"}</CardTitle>
            <CardDescription>
              {th ? "จัดการหมวดหมู่สินค้า" : "Manage product categories"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-ink-muted)]">
                    <th className="py-2 px-2">{th ? "รหัส" : "Code"}</th>
                    <th className="py-2 px-2">{th ? "ชื่อ (EN)" : "Name (EN)"}</th>
                    <th className="py-2 px-2">{th ? "ชื่อ (TH)" : "Name (TH)"}</th>
                    <th className="py-2 px-2">{th ? "ลำดับ" : "Order"}</th>
                    <th className="py-2 px-2">{th ? "จัดการ" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.length > 0 ? (
                    filteredCategories.map((c) => (
                      <tr
                        key={c.id}
                        className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-secondary)]"
                      >
                        <td className="py-3 px-2 font-mono text-xs">{c.code}</td>
                        <td className="py-3 px-2">{c.name_en}</td>
                        <td className="py-3 px-2">{c.name_th}</td>
                        <td className="py-3 px-2 text-center text-[var(--color-ink-muted)]">
                          {c.sort_order}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <button className="text-[var(--color-primary)] hover:underline text-xs">
                            {th ? "แก้ไข" : "Edit"}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[var(--color-ink-muted)]">
                        {th ? "ไม่มีข้อมูล" : "No records found"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Units Tab */}
      {activeTab === "units" && (
        <Card>
          <CardHeader>
            <CardTitle>{th ? "หน่วยนับ" : "Units"}</CardTitle>
            <CardDescription>
              {th ? "จัดการหน่วยวัดสินค้า" : "Manage measurement units"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-ink-muted)]">
                    <th className="py-2 px-2">{th ? "รหัส" : "Code"}</th>
                    <th className="py-2 px-2">{th ? "ชื่อ (EN)" : "Name (EN)"}</th>
                    <th className="py-2 px-2">{th ? "ชื่อ (TH)" : "Name (TH)"}</th>
                    <th className="py-2 px-2">{th ? "ลำดับ" : "Order"}</th>
                    <th className="py-2 px-2">{th ? "จัดการ" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUnits.length > 0 ? (
                    filteredUnits.map((u) => (
                      <tr
                        key={u.id}
                        className="border-b border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-secondary)]"
                      >
                        <td className="py-3 px-2 font-mono text-xs">{u.code}</td>
                        <td className="py-3 px-2">{u.name_en}</td>
                        <td className="py-3 px-2">{u.name_th}</td>
                        <td className="py-3 px-2 text-center text-[var(--color-ink-muted)]">
                          {u.sort_order}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <button className="text-[var(--color-primary)] hover:underline text-xs">
                            {th ? "แก้ไข" : "Edit"}
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[var(--color-ink-muted)]">
                        {th ? "ไม่มีข้อมูล" : "No records found"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
