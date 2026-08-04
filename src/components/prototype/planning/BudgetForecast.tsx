"use client";

import { useState } from 'react'
import { type Lang, tr } from '@/lib/i18n'

interface Props { lang: Lang }

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

interface LineItem {
  id: string
  label: { en: string; th: string }
  type: 'revenue' | 'expense' | 'total'
  indent: number
  months: { budget: number; forecast: number; actual: number; locked: boolean }[]
  customLabel?: string
  deletable?: boolean
}

function buildLines(): LineItem[] {
  const mk = (budget: number[], forecast: number[], actual: number[]): LineItem['months'] =>
    budget.map((b, i) => ({ budget: b, forecast: forecast[i] ?? 0, actual: actual[i] ?? 0, locked: actual[i] > 0 }))

  return [
    // Revenue group
    { id: 'rev_walkin', label: { en: 'Walk-in Sales', th: 'ยอดขายหน้าร้าน' }, type: 'revenue', indent: 1,
      months: mk(
        [125000,125000,125000,150000,140000,160000,170000,170000,170000,175000,175000,180000],
        [122000,130000,120000,148000,135000,162000,178000,172000,175000,178000,180000,185000],
        [120000,135000,118000,145000,132000,160000,175000,0,0,0,0,0]) },
    { id: 'rev_online', label: { en: 'Online Sales', th: 'ยอดขายออนไลน์' }, type: 'revenue', indent: 1,
      months: mk(
        [90000,100000,110000,130000,145000,158000,190000,195000,200000,205000,210000,220000],
        [87000,102000,112000,136000,146000,160000,195000,195000,202000,207000,212000,222000],
        [85000,105000,112000,138000,148000,162000,198000,0,0,0,0,0]) },
    { id: 'rev_delivery', label: { en: 'Delivery', th: 'ดิลิเวอรี่' }, type: 'revenue', indent: 1,
      months: mk(
        [48000,55000,60000,70000,70000,85000,92000,95000,98000,100000,105000,110000],
        [46000,53000,58000,71000,68000,87000,94000,96000,100000,103000,107000,112000],
        [45000,52000,58000,72000,68000,88000,95000,0,0,0,0,0]) },
    { id: 'rev_total', label: { en: 'Total Revenue', th: 'รายได้รวม' }, type: 'total', indent: 0,
      months: Array(12).fill({ budget: 0, forecast: 0, actual: 0, locked: false }) },
    // Expense group
    { id: 'exp_cogs', label: { en: 'COGS', th: 'ต้นทุนขาย' }, type: 'expense', indent: 1,
      months: mk(
        [122000,129000,134000,164000,160000,185000,202000,205000,208000,213000,218000,227000],
        [120000,132000,134000,162000,157000,183000,206000,207000,210000,216000,221000,230000],
        [118000,135000,133000,163000,156000,182000,205000,0,0,0,0,0]) },
    { id: 'exp_rent', label: { en: 'Rent', th: 'ค่าเช่า' }, type: 'expense', indent: 1,
      months: mk(Array(12).fill(18000), Array(12).fill(18000), [18000,18000,18000,18000,18000,18000,18000,0,0,0,0,0]) },
    { id: 'exp_mkt', label: { en: 'Marketing', th: 'การตลาด' }, type: 'expense', indent: 1,
      months: mk(
        [9000,10000,10000,12000,12000,15000,17000,18000,18000,20000,20000,22000],
        [8500,10000,9500,12000,11500,15000,18000,18000,18500,20000,20500,22000],
        [8000,10000,9500,12000,11000,15000,18000,0,0,0,0,0]) },
    { id: 'exp_util', label: { en: 'Utilities', th: 'สาธารณูปโภค' }, type: 'expense', indent: 1,
      months: mk(Array(12).fill(5000), Array(12).fill(5200), [4500,4800,4600,5200,5000,5500,5800,0,0,0,0,0]) },
    { id: 'exp_other', label: { en: 'Other', th: 'อื่นๆ' }, type: 'expense', indent: 1,
      months: mk(Array(12).fill(3500), Array(12).fill(4000), [3200,2800,3100,4000,3600,4200,4500,0,0,0,0,0]) },
    { id: 'exp_total', label: { en: 'Total Expenses', th: 'ค่าใช้จ่ายรวม' }, type: 'total', indent: 0,
      months: Array(12).fill({ budget: 0, forecast: 0, actual: 0, locked: false }) },
    { id: 'net_profit', label: { en: 'NET PROFIT', th: 'กำไรสุทธิ' }, type: 'total', indent: 0,
      months: Array(12).fill({ budget: 0, forecast: 0, actual: 0, locked: false }) },
  ]
}

type EditMode = 'budget' | 'forecast' | 'actual'
type MonthLock = boolean[]

export default function BudgetForecast({ lang }: Props) {
  const [lines, setLines] = useState<LineItem[]>(buildLines())
  const [editMode, setEditMode] = useState<EditMode>('budget')
  const [lockedMonths, setLockedMonths] = useState<MonthLock>(Array(12).fill(false))
  const [selectedMonth, setSelectedMonth] = useState(6)
  const [addingLine, setAddingLine] = useState(false)
  const [newLineLabel, setNewLineLabel] = useState('')
  const [newLineType, setNewLineType] = useState<'revenue' | 'expense'>('revenue')
  const [deleteLine, setDeleteLine] = useState<string | null>(null)

  const months = lang === 'th' ? MONTHS_TH : MONTHS_EN

  // Recompute totals
  const computed = lines.map((line) => {
    if (line.type !== 'total') return line
    const revLines = lines.filter((l) => l.type === 'revenue')
    const expLines = lines.filter((l) => l.type === 'expense')

    if (line.id === 'rev_total') {
      const months = Array(12).fill(0).map((_, i) => ({
        budget: revLines.reduce((s, l) => s + l.months[i].budget, 0),
        forecast: revLines.reduce((s, l) => s + l.months[i].forecast, 0),
        actual: revLines.reduce((s, l) => s + l.months[i].actual, 0),
        locked: lockedMonths[i],
      }))
      return { ...line, months }
    }
    if (line.id === 'exp_total') {
      const months = Array(12).fill(0).map((_, i) => ({
        budget: expLines.reduce((s, l) => s + l.months[i].budget, 0),
        forecast: expLines.reduce((s, l) => s + l.months[i].forecast, 0),
        actual: expLines.reduce((s, l) => s + l.months[i].actual, 0),
        locked: lockedMonths[i],
      }))
      return { ...line, months }
    }
    if (line.id === 'net_profit') {
      const revTotals = Array(12).fill(0).map((_, i) => ({ b: revLines.reduce((s, l) => s + l.months[i].budget, 0), f: revLines.reduce((s, l) => s + l.months[i].forecast, 0), a: revLines.reduce((s, l) => s + l.months[i].actual, 0) }))
      const expTotals = Array(12).fill(0).map((_, i) => ({ b: expLines.reduce((s, l) => s + l.months[i].budget, 0), f: expLines.reduce((s, l) => s + l.months[i].forecast, 0), a: expLines.reduce((s, l) => s + l.months[i].actual, 0) }))
      const months = Array(12).fill(0).map((_, i) => ({
        budget: revTotals[i].b - expTotals[i].b,
        forecast: revTotals[i].f - expTotals[i].f,
        actual: revTotals[i].a - expTotals[i].a,
        locked: lockedMonths[i],
      }))
      return { ...line, months }
    }
    return line
  })

  const updateCell = (lineId: string, monthIdx: number, field: EditMode, value: number) => {
    if (lockedMonths[monthIdx] && field === 'actual') return
    setLines((prev) => prev.map((l) => {
      if (l.id !== lineId || l.type === 'total') return l
      const newMonths = l.months.map((m, i) => i === monthIdx ? { ...m, [field]: value } : m)
      return { ...l, months: newMonths }
    }))
  }

  const toggleLockMonth = (mi: number) => {
    setLockedMonths((prev) => prev.map((v, i) => i === mi ? !v : v))
  }

  const addLine = () => {
    if (!newLineLabel.trim()) return
    const newLine: LineItem = {
      id: `custom_${Date.now()}`, label: { en: newLineLabel, th: newLineLabel },
      type: newLineType, indent: 1, deletable: true,
      months: Array(12).fill({ budget: 0, forecast: 0, actual: 0, locked: false }),
    }
    const insertIdx = newLineType === 'revenue'
      ? lines.findIndex((l) => l.id === 'rev_total')
      : lines.findIndex((l) => l.id === 'exp_total')
    const newLines = [...lines]
    newLines.splice(insertIdx, 0, newLine)
    setLines(newLines)
    setNewLineLabel('')
    setAddingLine(false)
  }

  const fmt = (n: number) => n === 0 ? '—' : `฿${Math.abs(n / 1000).toFixed(0)}k`
  const fmtFull = (n: number) => n === 0 ? '—' : `฿${Math.abs(n).toLocaleString()}`

  // (per-month slice retained in computed; selectedMonth drives the detail panel below)
  const netLine = computed.find((l) => l.id === 'net_profit')
  const netMonth = netLine?.months[selectedMonth]

  return (
    <div className="space-y-4 pb-24 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h2 className="font-semibold text-base" style={{ color: 'var(--foreground)' }}>{tr('budgetForecastTitle', lang)}</h2>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{lang === 'th' ? 'ปี 2568 · คลิกเซลล์เพื่อแก้ไข' : 'FY 2025 · Click cells to edit'}</p>
        </div>
        <div className="flex items-center gap-2 sm:ml-auto flex-wrap">
          {/* Edit mode */}
          <div className="flex rounded-lg border overflow-hidden text-xs" style={{ borderColor: 'var(--border)' }}>
            {(['budget', 'forecast', 'actual'] as EditMode[]).map((m) => (
              <button key={m} onClick={() => setEditMode(m)}
                className="px-3 py-1.5 font-medium"
                style={editMode === m ? { backgroundColor: 'var(--primary)', color: '#fff' } : { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>
                {tr(m, lang)}
              </button>
            ))}
          </div>
          <button onClick={() => setAddingLine(true)} className="text-xs px-3 py-1.5 rounded-lg font-medium" style={{ backgroundColor: '#eff6ff', color: 'var(--primary)' }}>
            {tr('addLine', lang)}
          </button>
        </div>
      </div>

      {/* Add line */}
      {addingLine && (
        <div className="rounded-xl border p-4 flex flex-col sm:flex-row gap-3" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <input type="text" value={newLineLabel} onChange={(e) => setNewLineLabel(e.target.value)} placeholder={lang === 'th' ? 'ชื่อรายการ' : 'Line item name'} className="flex-1 text-sm px-3 py-2 rounded-lg border outline-none" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--muted)', color: 'var(--foreground)' }} />
          <div className="flex rounded-lg border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <button onClick={() => setNewLineType('revenue')} className="px-3 py-2 text-xs font-medium" style={newLineType === 'revenue' ? { backgroundColor: '#059669', color: '#fff' } : { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>{lang === 'th' ? 'รายได้' : 'Revenue'}</button>
            <button onClick={() => setNewLineType('expense')} className="px-3 py-2 text-xs font-medium" style={newLineType === 'expense' ? { backgroundColor: '#d97706', color: '#fff' } : { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>{lang === 'th' ? 'ค่าใช้จ่าย' : 'Expense'}</button>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setAddingLine(false)} className="px-3 py-2 rounded-lg text-xs" style={{ backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>{tr('cancel', lang)}</button>
            <button onClick={addLine} className="px-4 py-2 rounded-lg text-xs font-semibold text-white" style={{ backgroundColor: 'var(--primary)' }}>{tr('add', lang)}</button>
          </div>
        </div>
      )}

      {/* Month selector + summary card */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {months.map((m, i) => (
          <button key={i} onClick={() => setSelectedMonth(i)}
            className="shrink-0 flex flex-col items-center px-3 py-2 rounded-xl transition-all"
            style={selectedMonth === i
              ? { backgroundColor: 'var(--primary)', color: '#fff' }
              : { backgroundColor: lockedMonths[i] ? '#f0fdf4' : 'var(--card)', color: 'var(--foreground)', border: `1px solid ${lockedMonths[i] ? '#86efac' : 'var(--border)'}` }}>
            <span className="text-xs font-semibold">{m}</span>
            {lockedMonths[i] && <span className="text-[9px] mt-0.5" style={{ color: selectedMonth === i ? '#bbf7d0' : '#15803d' }}>✓</span>}
          </button>
        ))}
      </div>

      {/* Month detail */}
      {netMonth && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: tr('budget', lang), val: netMonth.budget, color: '#7c3aed' },
            { label: tr('forecast', lang), val: netMonth.forecast, color: '#0284c7' },
            { label: tr('actual', lang), val: netMonth.actual, color: netMonth.actual >= 0 ? '#059669' : '#dc2626' },
          ].map((c) => (
            <div key={c.label} className="rounded-xl p-3 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
              <div className="text-xs mb-1" style={{ color: 'var(--muted-foreground)' }}>{lang === 'th' ? `กำไรสุทธิ (${c.label})` : `Net Profit (${c.label})`}</div>
              <div className="font-mono font-bold text-sm" style={{ color: c.color }}>{fmtFull(c.val)}</div>
            </div>
          ))}
        </div>
      )}

      {/* Annual table */}
      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="text-xs" style={{ minWidth: 900, width: '100%' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                <th className="text-left px-4 py-3 font-semibold sticky left-0" style={{ backgroundColor: '#0f172a', color: '#94a3b8', minWidth: 160 }}>
                  {lang === 'th' ? 'รายการ' : 'Line Item'}
                </th>
                {months.map((m, i) => (
                  <th key={i} className="text-center px-1 py-3 font-medium" style={{ color: lockedMonths[i] ? '#86efac' : i === selectedMonth ? '#7dd3fc' : '#64748b', minWidth: 64 }}>
                    <div>{m}</div>
                    {i <= 6 && (
                      <button onClick={() => toggleLockMonth(i)} className="text-[9px] mt-0.5"
                        title={lockedMonths[i] ? (lang === 'th' ? 'ปลดล็อค' : 'Unlock') : (lang === 'th' ? 'ล็อค/อนุมัติ' : 'Lock/Approve')}>
                        {lockedMonths[i] ? '🔒' : '○'}
                      </button>
                    )}
                  </th>
                ))}
                <th className="text-center px-3 py-3 font-semibold" style={{ color: '#94a3b8', minWidth: 72 }}>
                  {lang === 'th' ? 'รวม' : 'Total'}
                </th>
              </tr>
            </thead>
            <tbody>
              {computed.map((line) => {
                const isTotal = line.type === 'total'
                // line.type drives styling further down; no local needed here
                const rowBg = isTotal ? '#f8fafc' : undefined
                const fontWeight = isTotal ? 700 : 400
                const label = line.customLabel ?? line.label[lang]

                const totalBudget = line.months.reduce((s, m) => s + m.budget, 0)
                const totalForecast = line.months.reduce((s, m) => s + m.forecast, 0)
                const totalActual = line.months.reduce((s, m) => s + m.actual, 0)
                const totalVal = editMode === 'budget' ? totalBudget : editMode === 'forecast' ? totalForecast : totalActual

                return (
                  <tr key={line.id} className="border-t" style={{ borderColor: 'var(--border)', backgroundColor: rowBg }}>
                    <td className="px-4 py-2 font-medium sticky left-0" style={{ backgroundColor: rowBg ?? 'var(--card)', paddingLeft: 16 + line.indent * 12, fontWeight, color: 'var(--foreground)' }}>
                      <div className="flex items-center gap-2">
                        <span>{label}</span>
                        {line.deletable && (
                          <button onClick={() => setDeleteLine(line.id)} className="opacity-30 hover:opacity-100 text-[10px]" style={{ color: '#dc2626' }}>✕</button>
                        )}
                      </div>
                    </td>
                    {line.months.map((m, i) => {
                      const val = editMode === 'budget' ? m.budget : editMode === 'forecast' ? m.forecast : m.actual
                      const isLocked = lockedMonths[i] || isTotal
                      const isActive = i === selectedMonth
                      return (
                        <td key={i} className="text-center px-1 py-2"
                          style={{ backgroundColor: isActive ? '#f0f9ff' : undefined }}>
                          {isLocked || isTotal ? (
                            <span className="font-mono" style={{ fontWeight, color: isTotal ? (val >= 0 ? '#059669' : '#dc2626') : 'var(--foreground)' }}>
                              {fmt(val)}
                            </span>
                          ) : (
                            <EditableCell value={val} onSave={(v) => updateCell(line.id, i, editMode, v)} />
                          )}
                        </td>
                      )
                    })}
                    <td className="px-2 py-2 text-center font-mono font-bold" style={{ color: isTotal ? (totalVal >= 0 ? '#059669' : '#dc2626') : 'var(--foreground)' }}>
                      {fmt(totalVal)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 border-t text-xs" style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>
          {lang === 'th' ? '* 🔒 = เดือนที่ล็อค/อนุมัติแล้ว ไม่สามารถแก้ไข Actual ได้' : '* 🔒 = locked/approved month — Actual is read-only'}
        </div>
      </div>

      {/* Delete confirmation */}
      {deleteLine && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="rounded-2xl p-6 w-full max-w-sm shadow-xl" style={{ backgroundColor: 'var(--card)' }}>
            <h3 className="font-semibold mb-1" style={{ color: 'var(--foreground)' }}>{tr('confirmDelete', lang)}</h3>
            <p className="text-sm mb-4" style={{ color: 'var(--muted-foreground)' }}>{tr('deleteConfirmText', lang)}</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteLine(null)} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ backgroundColor: 'var(--muted)', color: 'var(--foreground)' }}>{tr('cancel', lang)}</button>
              <button onClick={() => { setLines((p) => p.filter((l) => l.id !== deleteLine)); setDeleteLine(null) }} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white" style={{ backgroundColor: '#dc2626' }}>{tr('delete', lang)}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function EditableCell({ value, onSave }: { value: number; onSave: (v: number) => void }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(String(value))

  const commit = () => {
    onSave(parseFloat(val) || 0)
    setEditing(false)
  }

  if (editing) {
    return (
      <input autoFocus type="number" value={val} onChange={(e) => setVal(e.target.value)}
        onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="w-16 text-center text-xs rounded px-1 py-0.5 border outline-none"
        style={{ borderColor: 'var(--primary)', backgroundColor: '#eff6ff', color: 'var(--foreground)' }} />
    )
  }
  return (
    <button onClick={() => { setVal(String(value)); setEditing(true) }}
      className="font-mono text-[11px] px-1 py-0.5 rounded hover:bg-blue-50 transition-colors w-full text-center"
      style={{ color: value > 0 ? 'var(--foreground)' : 'var(--muted-foreground)' }}>
      {value === 0 ? '—' : `฿${(value / 1000).toFixed(0)}k`}
    </button>
  )
}
