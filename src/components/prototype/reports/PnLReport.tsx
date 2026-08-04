"use client";

import { useState, Fragment } from 'react'
import { type Lang, tr } from '@/lib/i18n'

interface Props { lang: Lang }

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

interface LineItem {
  id: string
  label: { en: string; th: string }
  indent: number
  isHeader?: boolean
  isTotal?: boolean
  isSeparator?: boolean
  values: number[]      // actual (monthly)
  budget: number[]
  forecast: number[]
  editable?: boolean
  sign?: 1 | -1         // -1 for expense rows
  customLabel?: string
}

const buildRows = (): LineItem[] => [
  { id: 'rev_header', label: { en: 'REVENUE', th: 'รายได้' }, indent: 0, isHeader: true, values: Array(12).fill(0), budget: Array(12).fill(0), forecast: Array(12).fill(0), sign: 1 },
  { id: 'rev_walkin', label: { en: 'Walk-in', th: 'หน้าร้าน' }, indent: 1, editable: true, sign: 1,
    values: [120000, 135000, 118000, 145000, 132000, 160000, 175000, 0, 0, 0, 0, 0],
    budget: [125000, 125000, 125000, 150000, 140000, 160000, 170000, 170000, 170000, 175000, 175000, 180000],
    forecast: [122000, 130000, 120000, 148000, 135000, 162000, 178000, 172000, 175000, 178000, 180000, 185000] },
  { id: 'rev_online', label: { en: 'Online (Shopee/Lazada)', th: 'ออนไลน์' }, indent: 1, editable: true, sign: 1,
    values: [85000, 105000, 112000, 138000, 148000, 162000, 198000, 0, 0, 0, 0, 0],
    budget: [90000, 100000, 110000, 130000, 145000, 158000, 190000, 195000, 200000, 205000, 210000, 220000],
    forecast: [87000, 102000, 112000, 136000, 146000, 160000, 195000, 195000, 202000, 207000, 212000, 222000] },
  { id: 'rev_delivery', label: { en: 'Delivery Platforms', th: 'ดิลิเวอรี่' }, indent: 1, editable: true, sign: 1,
    values: [45000, 52000, 58000, 72000, 68000, 88000, 95000, 0, 0, 0, 0, 0],
    budget: [48000, 55000, 60000, 70000, 70000, 85000, 92000, 95000, 98000, 100000, 105000, 110000],
    forecast: [46000, 53000, 58000, 71000, 68000, 87000, 94000, 96000, 100000, 103000, 107000, 112000] },
  { id: 'rev_total', label: { en: 'Total Revenue', th: 'รายได้รวม' }, indent: 0, isTotal: true, sign: 1,
    values: [250000, 292000, 288000, 355000, 348000, 410000, 468000, 0, 0, 0, 0, 0],
    budget: [263000, 280000, 295000, 350000, 355000, 403000, 452000, 460000, 468000, 480000, 490000, 510000],
    forecast: [255000, 285000, 290000, 355000, 349000, 409000, 467000, 463000, 477000, 488000, 499000, 519000] },
  { id: 'sep1', label: { en: '', th: '' }, indent: 0, isSeparator: true, values: Array(12).fill(0), budget: Array(12).fill(0), forecast: Array(12).fill(0) },
  { id: 'cogs_header', label: { en: 'COST OF GOODS SOLD', th: 'ต้นทุนขาย (COGS)' }, indent: 0, isHeader: true, sign: -1, values: Array(12).fill(0), budget: Array(12).fill(0), forecast: Array(12).fill(0) },
  { id: 'cogs_raw', label: { en: 'Raw Materials', th: 'วัตถุดิบ' }, indent: 1, editable: true, sign: -1,
    values: [78000, 90000, 88000, 108000, 104000, 122000, 140000, 0, 0, 0, 0, 0],
    budget: [80000, 85000, 90000, 110000, 108000, 125000, 138000, 140000, 142000, 145000, 148000, 155000],
    forecast: [79000, 88000, 89000, 108000, 105000, 123000, 141000, 141000, 143000, 147000, 150000, 157000] },
  { id: 'cogs_labor', label: { en: 'Direct Labor', th: 'แรงงานทางตรง' }, indent: 1, editable: true, sign: -1,
    values: [40000, 45000, 45000, 55000, 52000, 60000, 65000, 0, 0, 0, 0, 0],
    budget: [42000, 44000, 44000, 54000, 52000, 60000, 64000, 65000, 66000, 68000, 70000, 72000],
    forecast: [41000, 44000, 45000, 54000, 52000, 60000, 65000, 66000, 67000, 69000, 71000, 73000] },
  { id: 'cogs_total', label: { en: 'Total COGS', th: 'รวมต้นทุนขาย' }, indent: 0, isTotal: true, sign: -1,
    values: [118000, 135000, 133000, 163000, 156000, 182000, 205000, 0, 0, 0, 0, 0],
    budget: [122000, 129000, 134000, 164000, 160000, 185000, 202000, 205000, 208000, 213000, 218000, 227000],
    forecast: [120000, 132000, 134000, 162000, 157000, 183000, 206000, 207000, 210000, 216000, 221000, 230000] },
  { id: 'gross_profit', label: { en: 'GROSS PROFIT', th: 'กำไรขั้นต้น' }, indent: 0, isTotal: true, sign: 1,
    values: [132000, 157000, 155000, 192000, 192000, 228000, 263000, 0, 0, 0, 0, 0],
    budget: [141000, 151000, 161000, 186000, 195000, 218000, 250000, 255000, 260000, 267000, 272000, 283000],
    forecast: [135000, 153000, 156000, 193000, 192000, 226000, 261000, 256000, 267000, 272000, 278000, 289000] },
  { id: 'sep2', label: { en: '', th: '' }, indent: 0, isSeparator: true, values: Array(12).fill(0), budget: Array(12).fill(0), forecast: Array(12).fill(0) },
  { id: 'opex_header', label: { en: 'OPERATING EXPENSES', th: 'ค่าใช้จ่ายดำเนินงาน' }, indent: 0, isHeader: true, sign: -1, values: Array(12).fill(0), budget: Array(12).fill(0), forecast: Array(12).fill(0) },
  { id: 'opex_rent', label: { en: 'Rent', th: 'ค่าเช่า' }, indent: 1, editable: true, sign: -1,
    values: [18000, 18000, 18000, 18000, 18000, 18000, 18000, 0, 0, 0, 0, 0],
    budget: Array(12).fill(18000), forecast: Array(12).fill(18000) },
  { id: 'opex_mkt', label: { en: 'Marketing', th: 'การตลาด' }, indent: 1, editable: true, sign: -1,
    values: [8000, 10000, 9500, 12000, 11000, 15000, 18000, 0, 0, 0, 0, 0],
    budget: [9000, 10000, 10000, 12000, 12000, 15000, 17000, 18000, 18000, 20000, 20000, 22000],
    forecast: [8500, 10000, 9500, 12000, 11500, 15000, 18000, 18000, 18500, 20000, 20500, 22000] },
  { id: 'opex_util', label: { en: 'Utilities', th: 'สาธารณูปโภค' }, indent: 1, editable: true, sign: -1,
    values: [4500, 4800, 4600, 5200, 5000, 5500, 5800, 0, 0, 0, 0, 0],
    budget: Array(12).fill(5000), forecast: Array(12).fill(5200) },
  { id: 'opex_other', label: { en: 'Other Expenses', th: 'ค่าใช้จ่ายอื่น' }, indent: 1, editable: true, sign: -1,
    values: [3200, 2800, 3100, 4000, 3600, 4200, 4500, 0, 0, 0, 0, 0],
    budget: Array(12).fill(3500), forecast: Array(12).fill(4000) },
  { id: 'opex_total', label: { en: 'Total OpEx', th: 'รวมค่าใช้จ่ายดำเนินงาน' }, indent: 0, isTotal: true, sign: -1,
    values: [33700, 35600, 35200, 39200, 37600, 42700, 46300, 0, 0, 0, 0, 0],
    budget: [35500, 36000, 36000, 40000, 38000, 43000, 45000, 46000, 46000, 48000, 48000, 50000],
    forecast: [34500, 35500, 35700, 39500, 38000, 43000, 46000, 46200, 46700, 48500, 48700, 50500] },
  { id: 'net_profit', label: { en: 'NET PROFIT', th: 'กำไรสุทธิ' }, indent: 0, isTotal: true, sign: 1,
    values: [98300, 121400, 119800, 152800, 154400, 185300, 216700, 0, 0, 0, 0, 0],
    budget: [105500, 115000, 125000, 146000, 157000, 175000, 205000, 209000, 214000, 219000, 224000, 233000],
    forecast: [100500, 117500, 120300, 153500, 154000, 183000, 215000, 209800, 220300, 223500, 229300, 238500] },
]

type ViewMode = 'actual' | 'budget' | 'forecast' | 'all'

export default function PnLReport({ lang }: Props) {
  const [rows, setRows] = useState<LineItem[]>(buildRows())
  const [viewMode, setViewMode] = useState<ViewMode>('all')
  const [editCell, setEditCell] = useState<{ rowId: string; col: number; field: 'values' | 'budget' | 'forecast' } | null>(null)
  const [editVal, setEditVal] = useState('')
  const [customRows, setCustomRows] = useState<LineItem[]>([])
  const [addingRow, setAddingRow] = useState(false)
  const [newRowLabel, setNewRowLabel] = useState('')
  const [newRowType, setNewRowType] = useState<'revenue' | 'expense'>('revenue')
  const [hiddenRows, setHiddenRows] = useState<Set<string>>(new Set())

  const allRows = [...rows, ...customRows]
  const visibleRows = allRows.filter((r) => !hiddenRows.has(r.id))
  const currentYear = 2025

  const commitEdit = () => {
    if (!editCell) return
    const val = parseFloat(editVal) || 0
    setRows((prev) => prev.map((r) => {
      if (r.id !== editCell.rowId) return r
      const arr = [...r[editCell.field]]
      arr[editCell.col] = val
      return { ...r, [editCell.field]: arr }
    }))
    setEditCell(null)
    setEditVal('')
  }

  const addCustomRow = () => {
    if (!newRowLabel.trim()) return
    const newRow: LineItem = {
      id: `custom_${Date.now()}`, label: { en: newRowLabel, th: newRowLabel },
      indent: 1, editable: true, sign: newRowType === 'revenue' ? 1 : -1,
      values: Array(12).fill(0), budget: Array(12).fill(0), forecast: Array(12).fill(0),
    }
    setCustomRows((prev) => [...prev, newRow])
    setNewRowLabel('')
    setAddingRow(false)
  }

  const fmt = (n: number) => {
    if (n === 0) return '—'
    return `฿${Math.abs(n / 1000).toFixed(0)}k`
  }

  const cellColor = (row: LineItem, val: number) => {
    if (row.isSeparator || row.isHeader) return 'var(--muted-foreground)'
    if (row.isTotal) return val >= 0 ? '#059669' : '#dc2626'
    return 'var(--foreground)'
  }

  return (
    <div className="space-y-4 pb-24 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h2 className="font-semibold text-base" style={{ color: 'var(--foreground)' }}>{tr('pnlTitle', lang)}</h2>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{lang === 'th' ? `ปี ${currentYear + 543}` : `FY ${currentYear}`} · {lang === 'th' ? 'แสดงเป็น พัน บาท' : 'Amounts in THB thousands'}</p>
        </div>
        <div className="flex items-center gap-2 sm:ml-auto flex-wrap">
          {/* View mode */}
          <div className="flex rounded-lg border overflow-hidden text-xs" style={{ borderColor: 'var(--border)' }}>
            {(['all', 'actual', 'budget', 'forecast'] as ViewMode[]).map((m) => (
              <button key={m} onClick={() => setViewMode(m)}
                className="px-2.5 py-1.5 font-medium capitalize"
                style={viewMode === m ? { backgroundColor: 'var(--primary)', color: '#fff' } : { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>
                {m === 'all' ? (lang === 'th' ? 'ทั้งหมด' : 'All') : tr(m === 'actual' ? 'actual' : m, lang)}
              </button>
            ))}
          </div>
          <button onClick={() => setAddingRow(true)} className="text-xs px-3 py-1.5 rounded-lg font-medium" style={{ backgroundColor: '#eff6ff', color: 'var(--primary)' }}>
            {tr('addLine', lang)}
          </button>
        </div>
      </div>

      {/* Add row form */}
      {addingRow && (
        <div className="rounded-xl border p-4 flex flex-col sm:flex-row gap-3" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <input type="text" value={newRowLabel} onChange={(e) => setNewRowLabel(e.target.value)} placeholder={lang === 'th' ? 'ชื่อรายการ' : 'Line item name'} className="flex-1 text-sm px-3 py-2 rounded-lg border outline-none" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--muted)', color: 'var(--foreground)' }} />
          <div className="flex rounded-lg border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <button onClick={() => setNewRowType('revenue')} className="px-3 py-2 text-xs font-medium" style={newRowType === 'revenue' ? { backgroundColor: '#059669', color: '#fff' } : { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>Revenue</button>
            <button onClick={() => setNewRowType('expense')} className="px-3 py-2 text-xs font-medium" style={newRowType === 'expense' ? { backgroundColor: '#dc2626', color: '#fff' } : { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>Expense</button>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setAddingRow(false)} className="px-3 py-2 rounded-lg text-xs" style={{ backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>{tr('cancel', lang)}</button>
            <button onClick={addCustomRow} className="px-4 py-2 rounded-lg text-xs font-semibold text-white" style={{ backgroundColor: 'var(--primary)' }}>{tr('add', lang)}</button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="text-xs" style={{ minWidth: viewMode === 'all' ? 1200 : 800, width: '100%' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a', color: '#94a3b8' }}>
                <th className="text-left px-4 py-3 font-semibold sticky left-0" style={{ backgroundColor: '#0f172a', minWidth: 160 }}>
                  {lang === 'th' ? 'รายการ' : 'Line Item'}
                </th>
                {MONTHS.map((m) => (
                  <th key={m} colSpan={viewMode === 'all' ? 3 : 1} className="text-center px-2 py-3 font-semibold" style={{ minWidth: viewMode === 'all' ? 120 : 70 }}>
                    {tr(m, lang)}
                  </th>
                ))}
                <th className="text-center px-3 py-3 font-semibold" colSpan={viewMode === 'all' ? 3 : 1} style={{ minWidth: viewMode === 'all' ? 120 : 70 }}>
                  {lang === 'th' ? 'รวม' : 'Total'}
                </th>
              </tr>
              {viewMode === 'all' && (
                <tr style={{ backgroundColor: '#1e293b', color: '#64748b' }}>
                  <th className="sticky left-0" style={{ backgroundColor: '#1e293b' }} />
                  {[...MONTHS, 'total'].map((m) => (
                    <Fragment key={m}>
                      <th key={`${m}-a`} className="text-center px-1 py-1.5 text-[10px]" style={{ color: '#94a3b8' }}>{lang === 'th' ? 'จริง' : 'Act'}</th>
                      <th key={`${m}-b`} className="text-center px-1 py-1.5 text-[10px]" style={{ color: '#64748b' }}>{lang === 'th' ? 'งบ' : 'Bud'}</th>
                      <th key={`${m}-f`} className="text-center px-1 py-1.5 text-[10px]" style={{ color: '#64748b' }}>{lang === 'th' ? 'คาด' : 'Fct'}</th>
                    </Fragment>
                  ))}
                </tr>
              )}
            </thead>
            <tbody>
              {visibleRows.map((row) => {
                if (row.isSeparator) return <tr key={row.id}><td colSpan={100} className="py-1" /></tr>

                const totalActual = row.values.reduce((s, v) => s + v, 0)
                const totalBudget = row.budget.reduce((s, v) => s + v, 0)
                const totalForecast = row.forecast.reduce((s, v) => s + v, 0)

                const rowBg = row.isTotal ? '#f8fafc' : row.isHeader ? '#f1f5f9' : undefined
                const fontWeight = row.isTotal || row.isHeader ? 600 : 400

                return (
                  <tr key={row.id} className="border-t" style={{ borderColor: 'var(--border)', backgroundColor: rowBg }}>
                    <td className="px-4 py-2 font-medium sticky left-0 flex items-center gap-2" style={{ backgroundColor: rowBg ?? 'var(--card)', paddingLeft: 16 + row.indent * 12, fontWeight, color: row.isHeader ? 'var(--foreground)' : 'var(--foreground)' }}>
                      {row.label[lang]}
                      {(row.editable || row.id.startsWith('custom_')) && (
                        <button onClick={() => setHiddenRows((prev) => { const s = new Set(prev); if (s.has(row.id)) { s.delete(row.id) } else { s.add(row.id) } return s })}
                          className="opacity-30 hover:opacity-100 text-[10px] ml-auto" style={{ color: 'var(--muted-foreground)' }}>
                          {hiddenRows.has(row.id) ? '👁' : '–'}
                        </button>
                      )}
                    </td>
                    {MONTHS.map((_, mi) => {
                      const isEditable = row.editable || row.id.startsWith('custom_')
                      const renderCell = (field: 'values' | 'budget' | 'forecast', val: number, dim?: boolean) => {
                        const isEditing = editCell?.rowId === row.id && editCell.col === mi && editCell.field === field
                        return isEditing ? (
                          <td key={`${mi}-${field}`} className="px-1 py-1 text-center">
                            <input autoFocus type="number" value={editVal} onChange={(e) => setEditVal(e.target.value)}
                              onBlur={commitEdit} onKeyDown={(e) => e.key === 'Enter' && commitEdit()}
                              className="w-16 text-center text-xs rounded px-1 py-0.5 border outline-none" style={{ borderColor: 'var(--primary)', backgroundColor: '#eff6ff', color: 'var(--foreground)' }} />
                          </td>
                        ) : (
                          <td key={`${mi}-${field}`}
                            className={`text-center px-1 py-2 font-mono text-[11px] ${isEditable && !row.isTotal && !row.isHeader ? 'cursor-pointer hover:bg-blue-50' : ''}`}
                            style={{ color: dim ? 'var(--muted-foreground)' : cellColor(row, val), fontWeight, opacity: dim ? 0.6 : 1 }}
                            onClick={() => { if (isEditable && !row.isTotal && !row.isHeader) { setEditCell({ rowId: row.id, col: mi, field }); setEditVal(String(val)) } }}>
                            {fmt(val)}
                          </td>
                        )
                      }

                      if (viewMode === 'all') return <Fragment key={mi}>{renderCell('values', row.values[mi])}{renderCell('budget', row.budget[mi], true)}{renderCell('forecast', row.forecast[mi], true)}</Fragment>
                      if (viewMode === 'actual') return renderCell('values', row.values[mi])
                      if (viewMode === 'budget') return renderCell('budget', row.budget[mi])
                      if (viewMode === 'forecast') return renderCell('forecast', row.forecast[mi])
                      return null
                    })}
                    {/* Total column */}
                    {viewMode === 'all' ? (
                      <>
                        <td className="text-center px-2 py-2 font-mono text-[11px] font-bold" style={{ color: cellColor(row, totalActual) }}>{fmt(totalActual)}</td>
                        <td className="text-center px-2 py-2 font-mono text-[11px]" style={{ color: 'var(--muted-foreground)', opacity: 0.7 }}>{fmt(totalBudget)}</td>
                        <td className="text-center px-2 py-2 font-mono text-[11px]" style={{ color: 'var(--muted-foreground)', opacity: 0.7 }}>{fmt(totalForecast)}</td>
                      </>
                    ) : viewMode === 'actual' ? (
                      <td className="text-center px-2 py-2 font-mono text-[11px] font-bold" style={{ color: cellColor(row, totalActual) }}>{fmt(totalActual)}</td>
                    ) : viewMode === 'budget' ? (
                      <td className="text-center px-2 py-2 font-mono text-[11px] font-bold" style={{ color: cellColor(row, totalBudget) }}>{fmt(totalBudget)}</td>
                    ) : (
                      <td className="text-center px-2 py-2 font-mono text-[11px] font-bold" style={{ color: cellColor(row, totalForecast) }}>{fmt(totalForecast)}</td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 border-t text-xs" style={{ borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>
          {lang === 'th' ? '* คลิกที่ตัวเลขเพื่อแก้ไข  — = ยังไม่มีข้อมูล' : '* Click any number to edit  — = no data entered'}
        </div>
      </div>
    </div>
  )
}
