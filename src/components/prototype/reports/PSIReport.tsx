"use client";

import { useState, Fragment } from 'react'
import { type Lang, tr } from '@/lib/i18n'

interface Props { lang: Lang }

interface Product {
  sku: string
  nameTh: string
  nameEn: string
  unit: string
  currentStock: number
  reorderPoint: number
  leadTimeDays: number
  weeklySales: number[]   // 8 weeks
  weeklyPurchase: number[]
}

const initialProducts: Product[] = [
  { sku: 'TH-001', nameTh: 'ชาไทย', nameEn: 'Thai Tea', unit: 'kg', currentStock: 48, reorderPoint: 20, leadTimeDays: 5, weeklySales: [12, 15, 11, 14, 13, 16, 18, 0], weeklyPurchase: [0, 50, 0, 0, 0, 0, 0, 0] },
  { sku: 'TH-002', nameTh: 'นมข้น', nameEn: 'Condensed Milk', unit: 'can', currentStock: 12, reorderPoint: 24, leadTimeDays: 3, weeklySales: [8, 10, 9, 11, 10, 12, 14, 0], weeklyPurchase: [0, 0, 0, 0, 0, 0, 0, 0] },
  { sku: 'CF-001', nameTh: 'กาแฟโบราณ', nameEn: 'Coffee Beans', unit: 'kg', currentStock: 0, reorderPoint: 15, leadTimeDays: 7, weeklySales: [5, 6, 5, 7, 6, 8, 9, 0], weeklyPurchase: [0, 0, 0, 0, 0, 0, 0, 0] },
  { sku: 'SU-001', nameTh: 'น้ำตาล', nameEn: 'Sugar', unit: 'kg', currentStock: 65, reorderPoint: 30, leadTimeDays: 3, weeklySales: [10, 12, 11, 13, 12, 14, 16, 0], weeklyPurchase: [0, 0, 0, 100, 0, 0, 0, 0] },
  { sku: 'CU-001', nameTh: 'แก้วพลาสติก', nameEn: 'Plastic Cups', unit: 'pcs', currentStock: 840, reorderPoint: 500, leadTimeDays: 4, weeklySales: [120, 145, 130, 160, 148, 172, 190, 0], weeklyPurchase: [0, 2000, 0, 0, 0, 0, 0, 0] },
  { sku: 'BX-002', nameTh: 'กล่องกระดาษ', nameEn: 'Paper Boxes', unit: 'pcs', currentStock: 180, reorderPoint: 200, leadTimeDays: 5, weeklySales: [45, 52, 48, 58, 55, 62, 70, 0], weeklyPurchase: [0, 0, 0, 0, 0, 0, 0, 0] },
]

const WEEKS = 8
const WEEK_LABELS = () => Array.from({ length: WEEKS }, (_, i) => `W${i + 1}`)

function computeEndingStock(product: Product): number[] {
  const ending: number[] = []
  let stock = product.currentStock
  for (let w = 0; w < WEEKS; w++) {
    stock = stock + product.weeklyPurchase[w] - product.weeklySales[w]
    ending.push(Math.max(0, stock))
  }
  return ending
}

function computeRecommendation(product: Product) {
  const sales = product.weeklySales.filter((s) => s > 0)
  const avgWeekly = sales.length ? sales.reduce((a, b) => a + b, 0) / sales.length : 0
  const ending = computeEndingStock(product)
  const latestStock = ending[ending.length - 1]
  const weeksCoverage = avgWeekly > 0 ? latestStock / avgWeekly : 999
  const leadTimeWeeks = product.leadTimeDays / 7

  let urgency: 'critical' | 'soon' | 'ok' = 'ok'
  let recommendQty = 0

  if (weeksCoverage < leadTimeWeeks + 1) { urgency = 'critical'; recommendQty = Math.ceil(avgWeekly * 6 - latestStock) }
  else if (weeksCoverage < 3) { urgency = 'soon'; recommendQty = Math.ceil(avgWeekly * 4 - latestStock) }

  return { avgWeekly, weeksCoverage, urgency, recommendQty: Math.max(0, recommendQty) }
}

const urgencyStyle = {
  critical: { bg: '#fee2e2', color: '#b91c1c', label: { en: 'Order Now!', th: 'สั่งด่วน!' } },
  soon: { bg: '#fef9c3', color: '#a16207', label: { en: 'Order Soon', th: 'สั่งเร็วๆ นี้' } },
  ok: { bg: '#dcfce7', color: '#15803d', label: { en: 'OK', th: 'ปกติ' } },
}

export default function PSIReport({ lang }: Props) {
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [selectedWeek, setSelectedWeek] = useState(6)
  const [editMode, setEditMode] = useState(false)

  const updateSales = (pIdx: number, week: number, val: number) => {
    setProducts((prev) => prev.map((p, i) => {
      if (i !== pIdx) return p
      const w = [...p.weeklySales]; w[week] = val
      return { ...p, weeklySales: w }
    }))
  }

  const updatePurchase = (pIdx: number, week: number, val: number) => {
    setProducts((prev) => prev.map((p, i) => {
      if (i !== pIdx) return p
      const w = [...p.weeklyPurchase]; w[week] = val
      return { ...p, weeklyPurchase: w }
    }))
  }

  const weekLabels = WEEK_LABELS()

  // Summary stats
  const criticalCount = products.filter((p) => computeRecommendation(p).urgency === 'critical').length
  const soonCount = products.filter((p) => computeRecommendation(p).urgency === 'soon').length

  return (
    <div className="space-y-4 pb-24 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h2 className="font-semibold text-base" style={{ color: 'var(--foreground)' }}>{tr('psiTitle', lang)}</h2>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
            {lang === 'th' ? `${criticalCount} รายการสั่งด่วน · ${soonCount} รายการควรสั่ง` : `${criticalCount} critical · ${soonCount} order soon`}
          </p>
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--muted-foreground)' }}>
            <input type="checkbox" checked={editMode} onChange={(e) => setEditMode(e.target.checked)} className="accent-sky-600" />
            {lang === 'th' ? 'แก้ไขข้อมูล' : 'Edit mode'}
          </label>
        </div>
      </div>

      {/* Alert cards */}
      {criticalCount > 0 && (
        <div className="rounded-xl p-4 border-l-4 flex gap-3" style={{ backgroundColor: '#fff5f5', borderColor: '#b91c1c' }}>
          <span className="text-lg">⚠️</span>
          <div>
            <div className="font-semibold text-sm" style={{ color: '#b91c1c' }}>
              {lang === 'th' ? `${criticalCount} รายการต้องสั่งซื้อทันที` : `${criticalCount} items need immediate reorder`}
            </div>
            <div className="text-xs mt-0.5" style={{ color: '#b91c1c', opacity: 0.8 }}>
              {products.filter((p) => computeRecommendation(p).urgency === 'critical').map((p) => lang === 'th' ? p.nameTh : p.nameEn).join(', ')}
            </div>
          </div>
        </div>
      )}

      {/* Recommendation summary */}
      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
        <div className="px-4 py-3 border-b font-semibold text-sm" style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
          {lang === 'th' ? 'คำแนะนำสั่งซื้อ' : 'Purchase Recommendations'}
        </div>
        <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {products.map((p) => {
            const rec = computeRecommendation(p)
            // ending stock is recomputed per week in the row below
            return (
              <div key={p.sku} className="flex items-center gap-3 px-4 py-3">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate" style={{ color: 'var(--foreground)' }}>{lang === 'th' ? p.nameTh : p.nameEn}</div>
                  <div className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
                    {lang === 'th' ? `สต็อกปัจจุบัน: ${p.currentStock} ${p.unit}` : `Stock: ${p.currentStock} ${p.unit}`}
                    {' · '}
                    {lang === 'th' ? `เฉลี่ย ${rec.avgWeekly.toFixed(1)} ${p.unit}/สัปดาห์` : `Avg ${rec.avgWeekly.toFixed(1)} ${p.unit}/wk`}
                    {' · '}
                    {lang === 'th' ? `เหลือ ${rec.weeksCoverage.toFixed(1)} สัปดาห์` : `${rec.weeksCoverage.toFixed(1)} wks left`}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: urgencyStyle[rec.urgency].bg, color: urgencyStyle[rec.urgency].color }}>
                    {urgencyStyle[rec.urgency].label[lang]}
                  </span>
                  {rec.recommendQty > 0 && (
                    <div className="text-xs mt-0.5 font-mono font-semibold" style={{ color: urgencyStyle[rec.urgency].color }}>
                      {lang === 'th' ? 'สั่ง' : 'Order'} {rec.recommendQty} {p.unit}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* PSI Detail table */}
      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
        <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
          <span className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>
            {lang === 'th' ? 'ตาราง PSI รายสัปดาห์' : 'Weekly PSI Table'}
          </span>
          <div className="flex gap-1">
            {weekLabels.map((w, i) => (
              <button key={i} onClick={() => setSelectedWeek(i)}
                className="text-xs px-2 py-1 rounded font-medium"
                style={selectedWeek === i ? { backgroundColor: 'var(--primary)', color: '#fff' } : { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>
                {w}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[600px]">
            <thead>
              <tr style={{ backgroundColor: 'var(--muted)' }}>
                <th className="text-left px-3 py-2.5 font-semibold" style={{ color: 'var(--muted-foreground)' }}>
                  {lang === 'th' ? 'สินค้า' : 'Product'}
                </th>
                {weekLabels.map((w) => (
                  <th key={w} colSpan={2} className="text-center px-2 py-2.5 font-semibold" style={{ color: 'var(--muted-foreground)' }}>{w}</th>
                ))}
                <th className="text-center px-3 py-2.5 font-semibold" style={{ color: 'var(--muted-foreground)' }}>
                  {lang === 'th' ? 'สต็อกปิด' : 'End Stock'}
                </th>
              </tr>
              <tr style={{ backgroundColor: 'var(--muted)', borderTop: '1px solid var(--border)' }}>
                <th className="px-3 py-1" />
                {weekLabels.map((w) => (
                  <Fragment key={w}>
                    <th key={`${w}-s`} className="text-center px-1 py-1 text-[10px] font-medium" style={{ color: '#64748b' }}>{lang === 'th' ? 'ขาย' : 'Sale'}</th>
                    <th key={`${w}-p`} className="text-center px-1 py-1 text-[10px] font-medium" style={{ color: '#0284c7' }}>{lang === 'th' ? 'ซื้อ' : 'PO'}</th>
                  </Fragment>
                ))}
                <th className="px-3 py-1" />
              </tr>
            </thead>
            <tbody>
              {products.map((p, pIdx) => {
                const ending = computeEndingStock(p)
                const rec = computeRecommendation(p)
                const finalStock = ending[WEEKS - 1]
                return (
                  <tr key={p.sku} className="border-t" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-3 py-2.5">
                      <div className="font-medium" style={{ color: 'var(--foreground)' }}>{lang === 'th' ? p.nameTh : p.nameEn}</div>
                      <div className="font-mono" style={{ color: 'var(--muted-foreground)' }}>{p.sku} · {p.unit}</div>
                    </td>
                    {Array.from({ length: WEEKS }, (_, wi) => (
                      <Fragment key={wi}>
                        <td key={`${p.sku}-s${wi}`} className="text-center px-1 py-2">
                          {editMode && wi === WEEKS - 1 ? (
                            <input type="number" value={p.weeklySales[wi]} onChange={(e) => updateSales(pIdx, wi, +e.target.value)}
                              className="w-12 text-center text-xs rounded px-1 py-0.5 border outline-none" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--muted)', color: 'var(--foreground)' }} />
                          ) : (
                            <span className="font-mono" style={{ color: p.weeklySales[wi] > 0 ? 'var(--foreground)' : 'var(--muted-foreground)' }}>
                              {p.weeklySales[wi] || '—'}
                            </span>
                          )}
                        </td>
                        <td key={`${p.sku}-p${wi}`} className="text-center px-1 py-2">
                          {editMode ? (
                            <input type="number" value={p.weeklyPurchase[wi]} onChange={(e) => updatePurchase(pIdx, wi, +e.target.value)}
                              className="w-14 text-center text-xs rounded px-1 py-0.5 border outline-none" style={{ borderColor: 'var(--border)', backgroundColor: '#eff6ff', color: '#0284c7' }} />
                          ) : (
                            <span className="font-mono" style={{ color: p.weeklyPurchase[wi] > 0 ? '#0284c7' : 'var(--muted-foreground)' }}>
                              {p.weeklyPurchase[wi] || '—'}
                            </span>
                          )}
                        </td>
                      </Fragment>
                    ))}
                    <td className="px-3 py-2.5 text-center">
                      <div className="font-mono font-semibold" style={{ color: finalStock <= p.reorderPoint ? '#dc2626' : '#059669' }}>
                        {finalStock} {p.unit}
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium" style={{ backgroundColor: urgencyStyle[rec.urgency].bg, color: urgencyStyle[rec.urgency].color }}>
                        {urgencyStyle[rec.urgency].label[lang]}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 border-t text-xs" style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>
          {lang === 'th' ? '* สีแดง = ต่ำกว่าจุดสั่งซื้อใหม่  สีน้ำเงิน = รายการ PO เข้า' : '* Red = below reorder point  Blue = incoming PO'}
        </div>
      </div>
    </div>
  )
}
