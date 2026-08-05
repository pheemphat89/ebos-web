"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { type Lang, tr } from "@/lib/i18n";
import type { DashboardData } from "@/features/dashboard/services/dashboard.service";

interface Props {
  data: DashboardData;
  lang: Lang;
  fromDate: string;
  toDate: string;
  isMtd: boolean;
}


export default function OwnerDashboard({
  data: initialData,
  lang,
  fromDate,
  toDate,
  isMtd,
}: Props) {
  const [data, setData] = useState(initialData);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const th = lang === "th";

  // Initialize lastUpdated on client side only
  useEffect(() => {
    setLastUpdated(new Date());
  }, []);

  // Auto-refresh every 10 minutes
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        setIsLoading(true);
        const params = new URLSearchParams();
        params.set("from", fromDate);
        params.set("to", toDate);
        const response = await fetch(
          `/api/dashboard?${params.toString()}`
        );
        if (response.ok) {
          const newData = await response.json();
          setData(newData);
          setLastUpdated(new Date());
        }
      } catch (error) {
        console.error("Dashboard refresh error:", error);
      } finally {
        setIsLoading(false);
      }
    }, 10 * 60 * 1000); // 10 minutes

    return () => clearInterval(interval);
  }, [fromDate, toDate]);

  const kpis = [
    {
      key: "totalRevenue",
      value: `฿${data.totalRevenue.toLocaleString(lang === "th" ? "th-TH" : "en-GB", {
        maximumFractionDigits: 0,
      })}`,
      change: "+0%",
      positive: true,
      color: "#0284c7",
      bg: "#eff6ff",
      icon: "↑",
    },
    {
      key: "totalOrders",
      value: data.totalOrders.toLocaleString(),
      change: "+0%",
      positive: true,
      color: "#059669",
      bg: "#f0fdf4",
      icon: "≡",
    },
    {
      key: "totalExpenses",
      value: `฿${data.totalExpenses.toLocaleString(lang === "th" ? "th-TH" : "en-GB", {
        maximumFractionDigits: 0,
      })}`,
      change: "+0%",
      positive: false,
      color: "#d97706",
      bg: "#fffbeb",
      icon: "↓",
    },
    {
      key: "netProfit",
      value: `฿${data.netProfit.toLocaleString(lang === "th" ? "th-TH" : "en-GB", {
        maximumFractionDigits: 0,
      })}`,
      change: "+0%",
      positive: true,
      color: "#7c3aed",
      bg: "#f5f3ff",
      icon: "◎",
    },
  ];

  const cashFlowKpis = [
    {
      key: "receivables",
      label: th ? "ลูกหนี้" : "Receivables",
      value: `฿${data.receivables.toLocaleString(lang === "th" ? "th-TH" : "en-GB", {
        maximumFractionDigits: 0,
      })}`,
      color: "#0284c7",
      bg: "#eff6ff",
    },
    {
      key: "payables",
      label: th ? "เจ้าหนี้" : "Payables",
      value: `฿${data.payables.toLocaleString(lang === "th" ? "th-TH" : "en-GB", {
        maximumFractionDigits: 0,
      })}`,
      color: "#ef4444",
      bg: "#fef2f2",
    },
  ];


  const statusStyle: Record<
    string,
    { bg: string; color: string }
  > = {
    paid: { bg: "#dcfce7", color: "#15803d" },
    pending: { bg: "#fef9c3", color: "#a16207" },
    draft: { bg: "#ede9fe", color: "#5b21b6" },
    cancelled: { bg: "#fee2e2", color: "#b91c1c" },
  };

  // Format date range for display
  const dateRange =
    isMtd && lang === "th"
      ? "เดือนนี้"
      : isMtd && lang === "en"
        ? "This Month"
        : `${fromDate} - ${toDate}`;

  return (
    <div className="space-y-6">
      {/* Date Range & Last Updated */}
      <div className="flex items-center justify-between text-xs" style={{ color: "var(--muted-foreground)" }}>
        <span>{dateRange}</span>
        {lastUpdated && (
          <span>
            {th ? "อัปเดตล่าสุด: " : "Last updated: "}
            {lastUpdated.toLocaleTimeString(lang === "th" ? "th-TH" : "en-GB")}
            {isLoading && " (กำลังอัปเดต...)"}
          </span>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.key}
            className="rounded-xl p-4 border"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
          >
            <div className="flex items-start justify-between mb-3">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center text-base font-bold"
                style={{ backgroundColor: kpi.bg, color: kpi.color }}
              >
                {kpi.icon}
              </div>
            </div>
            <div className="font-mono text-xl font-semibold" style={{ color: "var(--foreground)" }}>
              {kpi.value}
            </div>
            <div className="text-sm mt-0.5" style={{ color: "var(--muted-foreground)" }}>
              {tr(kpi.key, lang)}
            </div>
          </div>
        ))}
      </div>

      {/* Cash Flow KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {cashFlowKpis.map((kpi) => (
          <div
            key={kpi.key}
            className="rounded-xl p-4 border"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
          >
            <div className="text-sm mb-2" style={{ color: "var(--muted-foreground)" }}>
              {kpi.label}
            </div>
            <div className="font-mono text-2xl font-semibold" style={{ color: kpi.color }}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Expense Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          className="rounded-xl p-5 border"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
              {th ? "กำไรขั้นต้น" : "Gross Profit"}
            </h3>
            <span
              className="text-xs px-2 py-1 rounded-full"
              style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}
            >
              {dateRange}
            </span>
          </div>
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span style={{ color: "var(--muted-foreground)" }}>
                  {th ? "รายได้" : "Revenue"}
                </span>
                <span className="font-mono font-semibold" style={{ color: "var(--foreground)" }}>
                  {`฿${data.totalRevenue.toLocaleString(
                    lang === "th" ? "th-TH" : "en-GB",
                    { maximumFractionDigits: 0 }
                  )}`}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2" style={{ backgroundColor: "var(--muted)" }}>
                <div className="bg-blue-500 h-2 rounded-full" style={{ width: "100%", backgroundColor: "#0284c7" }} />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span style={{ color: "var(--muted-foreground)" }}>
                  {th ? "ค่าใช้จ่าย" : "Expenses"}
                </span>
                <span className="font-mono font-semibold" style={{ color: "var(--foreground)" }}>
                  {`฿${data.totalExpenses.toLocaleString(
                    lang === "th" ? "th-TH" : "en-GB",
                    { maximumFractionDigits: 0 }
                  )}`}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2" style={{ backgroundColor: "var(--muted)" }}>
                <div
                  className="h-2 rounded-full"
                  style={{
                    width: `${Math.min(
                      100,
                      (data.totalExpenses / data.totalRevenue) * 100
                    )}%`,
                    backgroundColor: "#d97706",
                  }}
                />
              </div>
            </div>
            <div className="border-t pt-3" style={{ borderColor: "var(--border)" }}>
              <div className="flex items-center justify-between text-sm font-semibold">
                <span style={{ color: "var(--muted-foreground)" }}>
                  {th ? "กำไร" : "Profit"}
                </span>
                <span className="font-mono" style={{ color: "#7c3aed" }}>
                  {`฿${data.netProfit.toLocaleString(
                    lang === "th" ? "th-TH" : "en-GB",
                    { maximumFractionDigits: 0 }
                  )}`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div
          className="rounded-xl p-5 border"
          style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
              {th ? "รายการล่าสุด" : "Recent Orders"}
            </h3>
          </div>
          <div className="space-y-2">
            {data.recentOrders.length > 0 ? (
              data.recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between py-1.5 border-b last:border-b-0"
                  style={{ borderColor: "var(--border)" }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                      style={{ backgroundColor: "var(--muted)", color: "var(--muted-foreground)" }}
                    >
                      {order.customer[0]}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate" style={{ color: "var(--foreground)" }}>
                        {order.customer}
                      </div>
                      <div className="text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
                        {order.id}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="text-xs px-1.5 py-0.5 rounded-full font-medium"
                      style={{
                        backgroundColor: statusStyle[order.status]?.bg || statusStyle.draft.bg,
                        color: statusStyle[order.status]?.color || statusStyle.draft.color,
                      }}
                    >
                      {order.status}
                    </span>
                    <span className="font-mono text-xs font-semibold" style={{ color: "var(--foreground)" }}>
                      ฿{order.amount.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-xs py-4 text-center" style={{ color: "var(--muted-foreground)" }}>
                {th ? "ไม่มีรายการ" : "No orders"}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Top Products */}
      <div
        className="rounded-xl p-5 border"
        style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
            {th ? "สินค้าชั้นนำ" : "Top Products"}
          </h3>
        </div>
        {data.topProducts.length > 0 ? (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.topProducts} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis
                type="number"
                tick={{ fontSize: 10, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}k`}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 10, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                width={80}
              />
              <Tooltip
                formatter={(v: unknown) => [
                  `฿${Number(v).toLocaleString()}`,
                  th ? "รายได้" : "Revenue",
                ]}
                contentStyle={{ borderRadius: 8, fontSize: 12 }}
              />
              <Bar dataKey="revenue" fill="#0284c7" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-xs py-8 text-center" style={{ color: "var(--muted-foreground)" }}>
            {th ? "ไม่มีข้อมูลสินค้า" : "No products data"}
          </div>
        )}
      </div>
    </div>
  );
}
