"use client";

import {
  ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis,
} from 'recharts'
import { useState } from 'react'
import { type Lang, tr } from '@/lib/i18n'

interface Props { lang: Lang }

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
