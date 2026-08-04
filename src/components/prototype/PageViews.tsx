"use client";

import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, RadarChart, Radar,
  PolarGrid, PolarAngleAxis,
} from 'recharts'
import { useState } from 'react'
import { type Lang, tr } from '@/lib/i18n'

interface Props { lang: Lang }

// ─── Sales ────────────────────────────────────────────────────────────────────

const salesData = [
  { month: 'Jan', target: 400000, actual: 385000 },
  { month: 'Feb', target: 420000, actual: 432000 },
  { month: 'Mar', target: 450000, actual: 418000 },
  { month: 'Apr', target: 480000, actual: 510000 },
  { month: 'May', target: 500000, actual: 475000 },
  { month: 'Jun', target: 520000, actual: 545000 },
  { month: 'Jul', target: 550000, actual: 512000 },
]

const channelData = [
  { channel: 'Walk-in', value: 42 },
  { channel: 'LINE OA', value: 28 },
  { channel: 'Grab Food', value: 18 },
  { channel: 'Shopee', value: 8 },
  { channel: 'Other', value: 4 },
]

export function SalesView({ lang }: Props) {
  const statCards = [
    { label: lang === 'th' ? 'ยอดขายเดือนนี้' : 'This Month Sales', value: '฿512,400', change: '+14.2%', positive: true },
    { label: lang === 'th' ? 'จำนวนออเดอร์' : 'Total Orders', value: '4,218', change: '+8.7%', positive: true },
    { label: lang === 'th' ? 'ค่าเฉลี่ยต่อออเดอร์' : 'Avg. Order Value', value: '฿121', change: '+5.0%', positive: true },
    { label: lang === 'th' ? 'อัตราแปลง' : 'Conversion Rate', value: '3.4%', change: '-0.2%', positive: false },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <div key={s.label} className="rounded-xl p-4 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
            <div className="text-sm mb-1" style={{ color: 'var(--muted-foreground)' }}>{s.label}</div>
            <div className="font-mono text-xl font-semibold" style={{ color: 'var(--foreground)' }}>{s.value}</div>
            <div className="text-xs mt-1 font-medium" style={{ color: s.positive ? '#059669' : '#dc2626' }}>{s.change}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl p-5 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--foreground)' }}>{tr('monthlySales', lang)}</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={salesData} margin={{ left: -20, right: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: unknown) => `฿${Number(v).toLocaleString()}`} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="target" name={tr('target', lang)} fill="#e2e8f0" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actual" name={tr('actual', lang)} fill="#0284c7" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl p-5 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--foreground)' }}>{tr('salesByChannel', lang)}</h3>
          <div className="space-y-3 mt-2">
            {channelData.map((c) => (
              <div key={c.channel}>
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: 'var(--foreground)' }}>{c.channel}</span>
                  <span className="font-mono font-medium" style={{ color: 'var(--foreground)' }}>{c.value}%</span>
                </div>
                <div className="h-2 rounded-full" style={{ backgroundColor: 'var(--muted)' }}>
                  <div className="h-2 rounded-full" style={{ width: `${c.value}%`, backgroundColor: 'var(--primary)' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Finance ─────────────────────────────────────────────────────────────────

const cashFlowData = [
  { month: 'Jan', income: 285000, expense: 198000 },
  { month: 'Feb', income: 320000, expense: 210000 },
  { month: 'Mar', income: 298000, expense: 195000 },
  { month: 'Apr', income: 410000, expense: 240000 },
  { month: 'May', income: 375000, expense: 225000 },
  { month: 'Jun', income: 445000, expense: 260000 },
  { month: 'Jul', income: 512000, expense: 285000 },
]

export function FinanceView({ lang }: Props) {
  const cards = [
    { label: tr('income', lang), value: '฿512,400', color: '#059669', bg: '#f0fdf4' },
    { label: tr('expense', lang), value: '฿285,000', color: '#d97706', bg: '#fffbeb' },
    { label: tr('netProfit', lang), value: '฿227,400', color: '#0284c7', bg: '#eff6ff' },
    { label: tr('receivable', lang), value: '฿84,200', color: '#7c3aed', bg: '#f5f3ff' },
  ]

  const accounts = [
    { bank: 'กสิกรไทย / KBank', number: '***-**4-2218', balance: 485200 },
    { bank: 'ไทยพาณิชย์ / SCB', number: '***-**1-8830', balance: 128750 },
    { bank: 'กรุงเทพ / BBL', number: '***-**7-0042', balance: 62400 },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl p-4 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
            <div className="w-8 h-8 rounded-lg mb-3 flex items-center justify-center text-xs font-bold" style={{ backgroundColor: c.bg, color: c.color }}>฿</div>
            <div className="font-mono text-xl font-semibold" style={{ color: c.color }}>{c.value}</div>
            <div className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl p-5 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--foreground)' }}>{tr('cashFlow', lang)}</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={cashFlowData} margin={{ left: -20, right: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: unknown) => `฿${Number(v).toLocaleString()}`} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="income" stroke="#059669" strokeWidth={2} dot={{ r: 3 }} name={tr('income', lang)} />
              <Line type="monotone" dataKey="expense" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} name={tr('expense', lang)} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl p-5 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--foreground)' }}>{tr('bankAccount', lang)}</h3>
          <div className="space-y-3">
            {accounts.map((a) => (
              <div key={a.number} className="p-3 rounded-lg" style={{ backgroundColor: 'var(--muted)' }}>
                <div className="text-xs font-medium" style={{ color: 'var(--foreground)' }}>{a.bank}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{a.number}</div>
                <div className="font-mono font-semibold mt-1.5" style={{ color: 'var(--foreground)' }}>฿{a.balance.toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Inventory ────────────────────────────────────────────────────────────────

interface InventoryItem {
  sku: string
  nameTh: string
  nameEn: string
  categoryTh: string
  categoryEn: string
  stock: number
  reorder: number
  unit: string
  status: 'ok' | 'low' | 'out'
}

const inventoryItems: InventoryItem[] = [
  { sku: 'TH-001', nameTh: 'ชาไทย (กก.)', nameEn: 'Thai Tea (kg)', categoryTh: 'วัตถุดิบ', categoryEn: 'Raw Material', stock: 48, reorder: 20, unit: 'kg', status: 'ok' },
  { sku: 'TH-002', nameTh: 'นมข้น', nameEn: 'Condensed Milk', categoryTh: 'วัตถุดิบ', categoryEn: 'Raw Material', stock: 12, reorder: 24, unit: 'can', status: 'low' },
  { sku: 'CU-001', nameTh: 'แก้วพลาสติก (ชิ้น)', nameEn: 'Plastic Cups', categoryTh: 'บรรจุภัณฑ์', categoryEn: 'Packaging', stock: 840, reorder: 500, unit: 'pcs', status: 'ok' },
  { sku: 'CF-001', nameTh: 'กาแฟโบราณ (กก.)', nameEn: 'Coffee Beans (kg)', categoryTh: 'วัตถุดิบ', categoryEn: 'Raw Material', stock: 0, reorder: 15, unit: 'kg', status: 'out' },
  { sku: 'SU-001', nameTh: 'น้ำตาล (กก.)', nameEn: 'Sugar (kg)', categoryTh: 'วัตถุดิบ', categoryEn: 'Raw Material', stock: 65, reorder: 30, unit: 'kg', status: 'ok' },
  { sku: 'BX-002', nameTh: 'กล่องกระดาษ', nameEn: 'Paper Boxes', categoryTh: 'บรรจุภัณฑ์', categoryEn: 'Packaging', stock: 180, reorder: 200, unit: 'pcs', status: 'low' },
]

export function InventoryView({ lang }: Props) {
  const statusMap = {
    ok: { label: { en: 'In Stock', th: 'มีในสต็อก' }, bg: '#dcfce7', color: '#15803d' },
    low: { label: { en: 'Low Stock', th: 'สต็อกน้อย' }, bg: '#fef9c3', color: '#a16207' },
    out: { label: { en: 'Out of Stock', th: 'หมดสต็อก' }, bg: '#fee2e2', color: '#b91c1c' },
  }

  const summaryCards = [
    { label: lang === 'th' ? 'รายการทั้งหมด' : 'Total Items', value: '6', color: '#0284c7' },
    { label: lang === 'th' ? 'มีในสต็อก' : 'In Stock', value: '3', color: '#059669' },
    { label: lang === 'th' ? 'สต็อกน้อย' : 'Low Stock', value: '2', color: '#d97706' },
    { label: lang === 'th' ? 'หมดสต็อก' : 'Out of Stock', value: '1', color: '#dc2626' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((c) => (
          <div key={c.label} className="rounded-xl p-4 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
            <div className="font-mono text-2xl font-bold" style={{ color: c.color }}>{c.value}</div>
            <div className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
        <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
          <h3 className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{tr('inventory2', lang)}</h3>
          <button className="text-xs px-3 py-1.5 rounded-lg font-medium text-white" style={{ backgroundColor: 'var(--primary)' }}>
            + {tr('add', lang)}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: 'var(--muted)' }}>
                {[tr('sku', lang), tr('productName', lang), tr('category', lang), tr('stockLevel', lang), tr('reorderPoint', lang), tr('status', lang)].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inventoryItems.map((item) => (
                <tr key={item.sku} className="border-t" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-4 py-3 font-mono text-xs" style={{ color: 'var(--muted-foreground)' }}>{item.sku}</td>
                  <td className="px-4 py-3 text-xs font-medium" style={{ color: 'var(--foreground)' }}>{lang === 'th' ? item.nameTh : item.nameEn}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--muted-foreground)' }}>{lang === 'th' ? item.categoryTh : item.categoryEn}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold" style={{ color: 'var(--foreground)' }}>{item.stock} {item.unit}</td>
                  <td className="px-4 py-3 font-mono text-xs" style={{ color: 'var(--muted-foreground)' }}>{item.reorder} {item.unit}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: statusMap[item.status].bg, color: statusMap[item.status].color }}>
                      {statusMap[item.status].label[lang]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── AI Agents ────────────────────────────────────────────────────────────────

const radarData = [
  { subject: 'Sales', A: 88 },
  { subject: 'Inventory', A: 72 },
  { subject: 'Cash Flow', A: 91 },
  { subject: 'Customers', A: 65 },
  { subject: 'Expenses', A: 78 },
  { subject: 'Growth', A: 82 },
]

const getAiInsights = (lang: Lang) => [
  {
    type: 'prediction',
    icon: '◈',
    color: '#0284c7',
    bg: '#eff6ff',
    title: lang === 'th' ? 'พยากรณ์ยอดขายเดือนหน้า' : 'Next Month Sales Forecast',
    body: lang === 'th'
      ? 'คาดการณ์ยอดขาย ฿548,000–฿582,000 (+7–13%) จากแนวโน้มปัจจุบันและฤดูกาล'
      : 'Forecast: ฿548,000–฿582,000 (+7–13%) based on current trend and seasonal patterns.',
  },
  {
    type: 'anomaly',
    icon: '⚠',
    color: '#d97706',
    bg: '#fffbeb',
    title: lang === 'th' ? 'ตรวจพบความผิดปกติ' : 'Anomaly Detected',
    body: lang === 'th'
      ? 'ค่าใช้จ่ายหมวด "วัตถุดิบ" เพิ่มขึ้น 23% ในสัปดาห์ที่ผ่านมา — ควรตรวจสอบใบเสร็จ'
      : '"Raw Materials" cost surged 23% last week — review recent purchase receipts.',
  },
  {
    type: 'recommendation',
    icon: '✦',
    color: '#059669',
    bg: '#f0fdf4',
    title: lang === 'th' ? 'คำแนะนำ AI' : 'AI Recommendation',
    body: lang === 'th'
      ? 'สินค้า "กาแฟโบราณ" มีอัตราการขายสูงช่วง 9–11 น. — เพิ่มสต็อกและโปรโมชันช่วงเช้า'
      : '"Traditional Coffee" sells best 9–11 AM — boost morning stock and run a morning promotion.',
  },
]

interface ChatMsg { role: 'user' | 'ai'; text: string }

export function AIAgentsView({ lang }: Props) {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'ai',
      text: lang === 'th'
        ? 'สวัสดีครับ! ฉันคือ AI ที่ช่วยวิเคราะห์ธุรกิจของคุณ ถามอะไรได้เลยครับ'
        : "Hi! I'm your business AI assistant. Ask me anything about your performance.",
    },
  ])
  const [input, setInput] = useState('')

  const suggestedQuestions = lang === 'th'
    ? ['ยอดขายเดือนนี้เป็นอย่างไร?', 'สินค้าไหนขายดีที่สุด?', 'ควรเพิ่มสต็อกอะไรบ้าง?']
    : ['How are sales this month?', 'Which products sell best?', 'What should I restock?']

  const sendMessage = (text: string) => {
    if (!text.trim()) return
    const userMsg: ChatMsg = { role: 'user', text }
    const aiReply: ChatMsg = {
      role: 'ai',
      text: lang === 'th'
        ? 'กำลังวิเคราะห์ข้อมูลธุรกิจของคุณ... พบว่ายอดขายเดือนกรกฎาคมอยู่ที่ ฿512,400 เติบโต 14.2% จากเดือนที่แล้ว สินค้าขายดีที่สุดคือ ชาไทย (ชุด) ทำรายได้ ฿182,500'
        : 'Analyzing your business data... July sales totaled ฿512,400, up 14.2% MoM. Top seller is Thai Tea (Set) at ฿182,500 revenue.',
    }
    setMessages((prev) => [...prev, userMsg, aiReply])
    setInput('')
  }

  const insights = getAiInsights(lang)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-3">
          {insights.map((insight) => (
            <div key={insight.type} className="rounded-xl p-4 border flex gap-3" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-base" style={{ backgroundColor: insight.bg, color: insight.color }}>
                {insight.icon}
              </div>
              <div>
                <div className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{insight.title}</div>
                <div className="text-sm mt-1" style={{ color: 'var(--muted-foreground)' }}>{insight.body}</div>
              </div>
            </div>
          ))}

          <div className="rounded-xl p-5 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
            <h3 className="font-semibold text-sm mb-3" style={{ color: 'var(--foreground)' }}>
              {lang === 'th' ? 'สุขภาพธุรกิจโดยรวม' : 'Business Health Score'}
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Radar dataKey="A" stroke="#0284c7" fill="#0284c7" fillOpacity={0.15} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border flex flex-col" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', minHeight: '480px' }}>
          <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs" style={{ backgroundColor: '#eff6ff', color: '#0284c7' }}>✦</div>
            <span className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{tr('chatWithAI', lang)}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className="max-w-[85%] text-xs px-3 py-2"
                  style={msg.role === 'user'
                    ? { backgroundColor: 'var(--primary)', color: '#fff', borderRadius: '12px 12px 2px 12px' }
                    : { backgroundColor: 'var(--muted)', color: 'var(--foreground)', borderRadius: '12px 12px 12px 2px' }}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>
          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                className="text-xs px-2 py-1 rounded-full border"
                style={{ color: 'var(--primary)', borderColor: 'var(--primary)', backgroundColor: 'transparent' }}
              >
                {q}
              </button>
            ))}
          </div>
          <div className="p-3 border-t flex gap-2" style={{ borderColor: 'var(--border)' }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
              placeholder={tr('askAnything', lang)}
              className="flex-1 text-xs px-3 py-2 rounded-lg border outline-none"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--muted)', color: 'var(--foreground)' }}
            />
            <button
              onClick={() => sendMessage(input)}
              className="px-3 py-2 rounded-lg text-xs font-medium text-white"
              style={{ backgroundColor: 'var(--primary)' }}
            >
              {tr('send', lang)}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Generic placeholder ───────────────────────────────────────────────────────

const descriptions: Record<string, Record<Lang, string>> = {
  analysis: {
    en: 'Deep-dive analytics with custom date ranges, cohort analysis, and KPI trends.',
    th: 'วิเคราะห์เชิงลึกพร้อมช่วงวันที่ที่กำหนดเอง การวิเคราะห์กลุ่ม และแนวโน้ม KPI',
  },
  report: {
    en: 'Generate and export PDF/Excel reports: income statement, balance sheet, and more.',
    th: 'สร้างและส่งออกรายงาน PDF/Excel: งบกำไรขาดทุน งบดุล และอื่นๆ',
  },
  purchase: {
    en: 'Manage purchase orders, supplier contacts, and incoming goods tracking.',
    th: 'จัดการใบสั่งซื้อ ข้อมูลผู้จำหน่าย และการติดตามสินค้าเข้า',
  },
  dataSetup: {
    en: 'Configure products, categories, suppliers, customers, and tax settings.',
    th: 'ตั้งค่าสินค้า หมวดหมู่ ผู้จำหน่าย ลูกค้า และการตั้งค่าภาษี',
  },
  settings: {
    en: 'Manage account details, permissions, integrations, and notification preferences.',
    th: 'จัดการบัญชี สิทธิ์ การเชื่อมต่อ และการแจ้งเตือน',
  },
}

export function PlaceholderView({ lang, pageKey }: { lang: Lang; pageKey: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl mb-4" style={{ backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>
        ◈
      </div>
      <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--foreground)' }}>{tr(pageKey, lang)}</h2>
      <p className="max-w-md text-sm" style={{ color: 'var(--muted-foreground)' }}>
        {descriptions[pageKey]?.[lang] ?? (lang === 'th' ? 'กำลังพัฒนา...' : 'Coming soon...')}
      </p>
    </div>
  )
}
