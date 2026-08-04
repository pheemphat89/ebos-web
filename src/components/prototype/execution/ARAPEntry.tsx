"use client";

import { useState } from 'react'
import { type Lang, tr } from '@/lib/i18n'

interface Props { lang: Lang }

interface ARAPRecord {
  id: string
  date: string
  dueDate: string
  type: 'ar' | 'ap'
  category: string
  counterparty: string
  description: string
  amount: number
  status: 'pending' | 'approved' | 'paid' | 'overdue'
  customFields: { key: string; value: string }[]
}

const AR_CATEGORIES = ['Sales Revenue', 'Service Fee', 'Refund Receivable', 'Other Income']
const AP_CATEGORIES = ['Raw Material', 'Rent', 'Utilities', 'Labor', 'Marketing', 'Logistics', 'Other Expense']

const statusColors = {
  pending: { bg: '#fef9c3', color: '#a16207', label: { en: 'Pending', th: 'รอดำเนินการ' } },
  approved: { bg: '#dbeafe', color: '#1d4ed8', label: { en: 'Approved', th: 'อนุมัติแล้ว' } },
  paid: { bg: '#dcfce7', color: '#15803d', label: { en: 'Paid', th: 'ชำระแล้ว' } },
  overdue: { bg: '#fee2e2', color: '#b91c1c', label: { en: 'Overdue', th: 'เกินกำหนด' } },
}

const seed: ARAPRecord[] = [
  { id: 'AR-001', date: '2025-07-01', dueDate: '2025-07-31', type: 'ar', category: 'Sales Revenue', counterparty: 'บริษัท ABC จำกัด', description: 'ยอดขายเดือนมิถุนายน', amount: 85000, status: 'approved', customFields: [] },
  { id: 'AP-001', date: '2025-07-01', dueDate: '2025-07-15', type: 'ap', category: 'Rent', counterparty: 'นายสมชาย เจ้าของที่', description: 'ค่าเช่าร้าน เดือน ก.ค.', amount: 18000, status: 'paid', customFields: [] },
  { id: 'AP-002', date: '2025-07-02', dueDate: '2025-07-10', type: 'ap', category: 'Raw Material', counterparty: 'บริษัท ชาไทย จำกัด', description: 'PO-001 วัตถุดิบ', amount: 18400, status: 'pending', customFields: [] },
  { id: 'AR-002', date: '2025-07-03', dueDate: '2025-07-20', type: 'ar', category: 'Service Fee', counterparty: 'ร้านค้า XYZ', description: 'ค่าบริการจัดส่ง', amount: 3200, status: 'pending', customFields: [] },
]

const emptyRecord = (type: 'ar' | 'ap' = 'ar'): ARAPRecord => ({
  id: '', date: new Date().toISOString().slice(0, 10), dueDate: '',
  type, category: type === 'ar' ? AR_CATEGORIES[0] : AP_CATEGORIES[0],
  counterparty: '', description: '', amount: 0, status: 'pending', customFields: [],
})

export default function ARAPEntry({ lang }: Props) {
  const [records, setRecords] = useState<ARAPRecord[]>(seed)
  const [form, setForm] = useState<ARAPRecord | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'ar' | 'ap'>('all')
  const [newField, setNewField] = useState('')

  const filtered = records.filter((r) => {
    const q = search.toLowerCase()
    const matchSearch = !q || r.counterparty.toLowerCase().includes(q) || r.id.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
    const matchType = typeFilter === 'all' || r.type === typeFilter
    return matchSearch && matchType
  })

  const totalAR = filtered.filter((r) => r.type === 'ar').reduce((s, r) => s + r.amount, 0)
  const totalAP = filtered.filter((r) => r.type === 'ap').reduce((s, r) => s + r.amount, 0)
  const balance = totalAR - totalAP

  const save = () => {
    if (!form) return
    const rec = { ...form }
    if (!rec.id) rec.id = `${rec.type.toUpperCase()}-${String(records.length + 1).padStart(3, '0')}`
    setRecords((prev) => {
      const idx = prev.findIndex((r) => r.id === rec.id)
      return idx >= 0 ? prev.map((r, i) => (i === idx ? rec : r)) : [rec, ...prev]
    })
    setForm(null)
  }

  const categories = form?.type === 'ar' ? AR_CATEGORIES : AP_CATEGORIES

  return (
    <div className="space-y-4 pb-24 lg:pb-6">
      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl p-3 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="text-xs mb-1" style={{ color: 'var(--muted-foreground)' }}>{lang === 'th' ? 'ลูกหนี้รวม (AR)' : 'Total AR'}</div>
          <div className="font-mono font-semibold text-sm" style={{ color: '#059669' }}>฿{totalAR.toLocaleString()}</div>
        </div>
        <div className="rounded-xl p-3 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="text-xs mb-1" style={{ color: 'var(--muted-foreground)' }}>{lang === 'th' ? 'เจ้าหนี้รวม (AP)' : 'Total AP'}</div>
          <div className="font-mono font-semibold text-sm" style={{ color: '#d97706' }}>฿{totalAP.toLocaleString()}</div>
        </div>
        <div className="rounded-xl p-3 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="text-xs mb-1" style={{ color: 'var(--muted-foreground)' }}>{lang === 'th' ? 'คงเหลือสุทธิ' : 'Net Balance'}</div>
          <div className="font-mono font-semibold text-sm" style={{ color: balance >= 0 ? '#0284c7' : '#dc2626' }}>฿{balance.toLocaleString()}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div>
          <h2 className="font-semibold text-base" style={{ color: 'var(--foreground)' }}>{tr('arApEntry', lang)}</h2>
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          <div className="flex rounded-lg border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            {(['all', 'ar', 'ap'] as const).map((t) => (
              <button key={t} onClick={() => setTypeFilter(t)}
                className="px-3 py-1.5 text-xs font-medium"
                style={typeFilter === t ? { backgroundColor: 'var(--primary)', color: '#fff' } : { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>
                {t === 'all' ? (lang === 'th' ? 'ทั้งหมด' : 'All') : t.toUpperCase()}
              </button>
            ))}
          </div>
          <input type="text" placeholder={tr('search', lang)} value={search} onChange={(e) => setSearch(e.target.value)}
            className="text-sm px-3 py-2 rounded-lg border outline-none flex-1 sm:w-36"
            style={{ backgroundColor: 'var(--muted)', borderColor: 'var(--border)', color: 'var(--foreground)' }} />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr style={{ backgroundColor: 'var(--muted)' }}>
                {[
                  { key: 'id', en: 'ID', th: 'รหัส' }, { key: 'type', en: 'Type', th: 'ประเภท' },
                  { key: 'date', en: 'Date', th: 'วันที่' }, { key: 'dueDate', en: 'Due', th: 'ครบกำหนด' },
                  { key: 'counterparty', en: 'Party', th: 'คู่ค้า' }, { key: 'category', en: 'Category', th: 'หมวด' },
                  { key: 'amount', en: 'Amount', th: 'จำนวนเงิน' }, { key: 'status', en: 'Status', th: 'สถานะ' },
                ].map((h) => <th key={h.key} className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{h[lang]}</th>)}
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan={9} className="text-center py-12 text-sm" style={{ color: 'var(--muted-foreground)' }}>{tr('noData', lang)}</td></tr>}
              {filtered.map((r) => (
                <tr key={r.id} className="border-t" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-3 py-2.5 text-xs font-mono font-semibold" style={{ color: 'var(--primary)' }}>{r.id}</td>
                  <td className="px-3 py-2.5">
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: r.type === 'ar' ? '#dcfce7' : '#fee2e2', color: r.type === 'ar' ? '#15803d' : '#b91c1c' }}>
                      {r.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-xs font-mono" style={{ color: 'var(--muted-foreground)' }}>{r.date}</td>
                  <td className="px-3 py-2.5 text-xs font-mono" style={{ color: 'var(--muted-foreground)' }}>{r.dueDate}</td>
                  <td className="px-3 py-2.5 text-xs font-medium" style={{ color: 'var(--foreground)' }}>{r.counterparty}</td>
                  <td className="px-3 py-2.5 text-xs" style={{ color: 'var(--muted-foreground)' }}>{r.category}</td>
                  <td className="px-3 py-2.5 text-xs font-mono font-semibold" style={{ color: r.type === 'ar' ? '#059669' : '#d97706' }}>
                    {r.type === 'ap' ? '-' : '+'}฿{r.amount.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: statusColors[r.status].bg, color: statusColors[r.status].color }}>
                      {statusColors[r.status].label[lang]}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setForm({ ...r, customFields: [...r.customFields] })} className="p-1.5 rounded-lg text-xs" style={{ color: 'var(--primary)', backgroundColor: '#eff6ff' }}>✎</button>
                      <button onClick={() => setDeleteId(r.id)} className="p-1.5 rounded-lg text-xs" style={{ color: '#dc2626', backgroundColor: '#fee2e2' }}>✕</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FABs — two types */}
      <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-20 flex flex-col gap-2">
        <button onClick={() => setForm(emptyRecord('ap'))}
          className="w-12 h-12 rounded-full shadow-lg flex items-center justify-center text-lg font-bold text-white"
          style={{ backgroundColor: '#d97706' }} title="Add AP">AP</button>
        <button onClick={() => setForm(emptyRecord('ar'))}
          className="w-14 h-14 rounded-full shadow-lg flex items-center justify-center text-lg font-bold text-white"
          style={{ backgroundColor: '#059669' }} title="Add AR">AR</button>
      </div>

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="rounded-2xl p-6 w-full max-w-sm shadow-xl" style={{ backgroundColor: 'var(--card)' }}>
            <h3 className="font-semibold mb-1" style={{ color: 'var(--foreground)' }}>{tr('confirmDelete', lang)}</h3>
            <p className="text-sm mb-4" style={{ color: 'var(--muted-foreground)' }}>{tr('deleteConfirmText', lang)}</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ backgroundColor: 'var(--muted)', color: 'var(--foreground)' }}>{tr('cancel', lang)}</button>
              <button onClick={() => { setRecords((p) => p.filter((r) => r.id !== deleteId)); setDeleteId(null) }} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white" style={{ backgroundColor: '#dc2626' }}>{tr('delete', lang)}</button>
            </div>
          </div>
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-50 flex flex-col lg:items-center lg:justify-center bg-black/40">
          <div className="flex-1 lg:flex-none lg:w-[560px] lg:max-h-[90vh] rounded-t-2xl lg:rounded-2xl shadow-2xl flex flex-col" style={{ backgroundColor: 'var(--card)', marginTop: 'auto' }}>
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: form.type === 'ar' ? '#dcfce7' : '#fee2e2', color: form.type === 'ar' ? '#15803d' : '#b91c1c' }}>{form.type.toUpperCase()}</span>
                <h2 className="font-semibold text-base" style={{ color: 'var(--foreground)' }}>{form.id ? tr('editRecord', lang) : tr('addRecord', lang)}</h2>
              </div>
              <button onClick={() => setForm(null)} className="w-8 h-8 flex items-center justify-center rounded-full" style={{ color: 'var(--muted-foreground)', backgroundColor: 'var(--muted)' }}>✕</button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Type toggle */}
              <div className="flex rounded-xl overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
                {(['ar', 'ap'] as const).map((t) => (
                  <button key={t} onClick={() => setForm({ ...form, type: t, category: t === 'ar' ? AR_CATEGORIES[0] : AP_CATEGORIES[0] })}
                    className="flex-1 py-2.5 text-sm font-semibold transition-colors"
                    style={form.type === t ? { backgroundColor: t === 'ar' ? '#059669' : '#d97706', color: '#fff' } : { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>
                    {t === 'ar' ? (lang === 'th' ? 'ลูกหนี้ (AR)' : 'Receivable (AR)') : (lang === 'th' ? 'เจ้าหนี้ (AP)' : 'Payable (AP)')}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="field-label">{tr('date', lang)}</label>
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="field-input" />
                </div>
                <div>
                  <label className="field-label">{tr('dueDate', lang)}</label>
                  <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="field-input" />
                </div>
                <div className="col-span-2">
                  <label className="field-label">{lang === 'th' ? 'คู่ค้า / บริษัท' : 'Counterparty / Company'}</label>
                  <input type="text" value={form.counterparty} onChange={(e) => setForm({ ...form, counterparty: e.target.value })} className="field-input" />
                </div>
                <div>
                  <label className="field-label">{tr('category', lang)}</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="field-input">
                    {categories.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="field-label">{tr('amount', lang)} (฿)</label>
                  <input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: +e.target.value })} className="field-input text-right" min={0} />
                </div>
                <div className="col-span-2">
                  <label className="field-label">{tr('description', lang)}</label>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="field-input resize-none" />
                </div>
                <div className="col-span-2">
                  <label className="field-label">{tr('status', lang)}</label>
                  <div className="flex flex-wrap gap-2">
                    {(['pending', 'approved', 'paid', 'overdue'] as const).map((s) => (
                      <button key={s} onClick={() => setForm({ ...form, status: s })}
                        className="text-xs px-3 py-1.5 rounded-full font-medium"
                        style={form.status === s ? { backgroundColor: statusColors[s].color, color: '#fff' } : { backgroundColor: statusColors[s].bg, color: statusColors[s].color }}>
                        {statusColors[s].label[lang]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {form.customFields.map((f, idx) => (
                <div key={idx} className="flex gap-2">
                  <input type="text" value={f.key} onChange={(e) => setForm({ ...form, customFields: form.customFields.map((cf, i) => i === idx ? { ...cf, key: e.target.value } : cf) })} className="field-input w-32" placeholder={tr('fieldName', lang)} />
                  <input type="text" value={f.value} onChange={(e) => setForm({ ...form, customFields: form.customFields.map((cf, i) => i === idx ? { ...cf, value: e.target.value } : cf) })} className="field-input flex-1" />
                  <button onClick={() => setForm({ ...form, customFields: form.customFields.filter((_, i) => i !== idx) })} className="text-red-400 p-1">✕</button>
                </div>
              ))}
              <div className="flex gap-2">
                <input type="text" value={newField} onChange={(e) => setNewField(e.target.value)} placeholder={tr('fieldName', lang)} className="field-input flex-1"
                  onKeyDown={(e) => { if (e.key === 'Enter' && newField.trim()) { setForm({ ...form, customFields: [...form.customFields, { key: newField.trim(), value: '' }] }); setNewField('') } }} />
                <button onClick={() => { if (newField.trim()) { setForm({ ...form, customFields: [...form.customFields, { key: newField.trim(), value: '' }] }); setNewField('') } }}
                  className="text-xs px-3 py-2 rounded-lg font-medium" style={{ backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>{tr('addField', lang)}</button>
              </div>
            </div>
            <div className="flex gap-3 p-4 border-t" style={{ borderColor: 'var(--border)' }}>
              <button onClick={() => setForm(null)} className="flex-1 py-3 rounded-xl text-sm font-medium" style={{ backgroundColor: 'var(--muted)', color: 'var(--foreground)' }}>{tr('cancel', lang)}</button>
              <button onClick={save} className="flex-1 py-3 rounded-xl text-sm font-semibold text-white" style={{ backgroundColor: 'var(--primary)' }}>{tr('save', lang)}</button>
            </div>
          </div>
        </div>
      )}
      <style>{`.field-input{width:100%;padding:8px 12px;border-radius:8px;border:1px solid var(--border);background:var(--muted);color:var(--foreground);font-size:13px;outline:none}.field-input:focus{border-color:var(--primary)}.field-label{display:block;font-size:11px;font-weight:500;margin-bottom:4px;color:var(--muted-foreground)}`}</style>
    </div>
  )
}
