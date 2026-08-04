"use client";

import { useState } from 'react'
import { type Lang, tr } from '@/lib/i18n'

interface Props { lang: Lang }

interface POItem { sku: string; product: string; qty: number; unit: string; unitPrice: number }
interface PO {
  id: string
  date: string
  supplier: string
  deliveryDate: string
  paymentTerms: string
  items: POItem[]
  status: 'draft' | 'submitted' | 'partial' | 'complete' | 'cancelled'
  total: number
  note: string
  customFields: { key: string; value: string }[]
}

const SUPPLIERS = ['บริษัท ชาไทย จำกัด', 'ร้านวัตถุดิบไทย', 'โรงงานน้ำตาลสุพรรณ', 'บรรจุภัณฑ์ดีเจ', 'อื่นๆ / Other']
const PO_STATUSES = ['draft', 'submitted', 'partial', 'complete', 'cancelled'] as const

const statusColors = {
  draft: { bg: '#f1f5f9', color: '#475569', label: { en: 'Draft', th: 'ฉบับร่าง' } },
  submitted: { bg: '#dbeafe', color: '#1d4ed8', label: { en: 'Submitted', th: 'ส่งแล้ว' } },
  partial: { bg: '#fef9c3', color: '#a16207', label: { en: 'Partial', th: 'บางส่วน' } },
  complete: { bg: '#dcfce7', color: '#15803d', label: { en: 'Complete', th: 'สมบูรณ์' } },
  cancelled: { bg: '#fee2e2', color: '#b91c1c', label: { en: 'Cancelled', th: 'ยกเลิก' } },
}

const seedPOs: PO[] = [
  {
    id: 'PO-001', date: '2025-07-01', supplier: 'บริษัท ชาไทย จำกัด',
    deliveryDate: '2025-07-10', paymentTerms: 'Net 30',
    items: [
      { sku: 'TH-001', product: 'ชาไทย', qty: 50, unit: 'kg', unitPrice: 320 },
      { sku: 'SU-001', product: 'น้ำตาล', qty: 100, unit: 'kg', unitPrice: 24 },
    ],
    status: 'submitted', total: 18400, note: '', customFields: [],
  },
  {
    id: 'PO-002', date: '2025-07-03', supplier: 'บรรจุภัณฑ์ดีเจ',
    deliveryDate: '2025-07-08', paymentTerms: 'COD',
    items: [{ sku: 'CU-001', product: 'แก้วพลาสติก', qty: 2000, unit: 'pcs', unitPrice: 1.8 }],
    status: 'complete', total: 3600, note: 'ส่งครบแล้ว', customFields: [],
  },
]

const emptyPO = (): PO => ({
  id: '', date: new Date().toISOString().slice(0, 10), supplier: SUPPLIERS[0],
  deliveryDate: '', paymentTerms: 'Net 30',
  items: [{ sku: '', product: '', qty: 1, unit: 'pcs', unitPrice: 0 }],
  status: 'draft', total: 0, note: '', customFields: [],
})

const ALL_COLS = ['date', 'supplier', 'deliveryDate', 'total', 'status']

export default function POEntry({ lang }: Props) {
  const [records, setRecords] = useState<PO[]>(seedPOs)
  const [form, setForm] = useState<PO | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(Object.fromEntries(ALL_COLS.map((c) => [c, true])))
  const [colMenuOpen, setColMenuOpen] = useState(false)
  const [newField, setNewField] = useState('')

  const filtered = records.filter((r) => !search || r.supplier.toLowerCase().includes(search.toLowerCase()) || r.id.toLowerCase().includes(search.toLowerCase()))
  const calcTotal = (items: POItem[]) => items.reduce((s, i) => s + i.qty * i.unitPrice, 0)

  const save = () => {
    if (!form) return
    const rec = { ...form, total: calcTotal(form.items) }
    if (!rec.id) rec.id = `PO-${String(records.length + 1).padStart(3, '0')}`
    setRecords((prev) => {
      const idx = prev.findIndex((r) => r.id === rec.id)
      return idx >= 0 ? prev.map((r, i) => (i === idx ? rec : r)) : [rec, ...prev]
    })
    setForm(null)
  }

  const colLabel: Record<string, { en: string; th: string }> = {
    date: { en: 'Date', th: 'วันที่' }, supplier: { en: 'Supplier', th: 'ผู้จัดจำหน่าย' },
    deliveryDate: { en: 'Delivery', th: 'วันส่ง' }, total: { en: 'Total', th: 'รวม' }, status: { en: 'Status', th: 'สถานะ' },
  }

  return (
    <div className="space-y-4 pb-24 lg:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h2 className="font-semibold text-base" style={{ color: 'var(--foreground)' }}>{tr('poEntry', lang)}</h2>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{filtered.length} {tr('items', lang)} · ฿{filtered.reduce((s, r) => s + r.total, 0).toLocaleString()}</p>
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          <input type="text" placeholder={tr('search', lang)} value={search} onChange={(e) => setSearch(e.target.value)}
            className="text-sm px-3 py-2 rounded-lg border outline-none flex-1 sm:w-40"
            style={{ backgroundColor: 'var(--muted)', borderColor: 'var(--border)', color: 'var(--foreground)' }} />
          <div className="relative">
            <button onClick={() => setColMenuOpen(!colMenuOpen)} className="p-2 rounded-lg border text-xs"
              style={{ backgroundColor: 'var(--muted)', borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>⊞</button>
            {colMenuOpen && (
              <div className="absolute right-0 top-10 z-20 rounded-xl border shadow-lg p-3 w-44" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
                <div className="text-xs font-semibold mb-2" style={{ color: 'var(--muted-foreground)' }}>{tr('showHideCols', lang)}</div>
                {ALL_COLS.map((c) => (
                  <label key={c} className="flex items-center gap-2 py-1 cursor-pointer">
                    <input type="checkbox" checked={visibleCols[c]} onChange={(e) => setVisibleCols({ ...visibleCols, [c]: e.target.checked })} className="accent-sky-600" />
                    <span className="text-xs" style={{ color: 'var(--foreground)' }}>{colLabel[c][lang]}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[400px]">
            <thead>
              <tr style={{ backgroundColor: 'var(--muted)' }}>
                <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>PO #</th>
                {visibleCols.date && <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.date[lang]}</th>}
                {visibleCols.supplier && <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.supplier[lang]}</th>}
                {visibleCols.deliveryDate && <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.deliveryDate[lang]}</th>}
                {visibleCols.total && <th className="text-right px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.total[lang]}</th>}
                {visibleCols.status && <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.status[lang]}</th>}
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && <tr><td colSpan={8} className="text-center py-12 text-sm" style={{ color: 'var(--muted-foreground)' }}>{tr('noData', lang)}</td></tr>}
              {filtered.map((r) => (
                <tr key={r.id} className="border-t" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-3 py-2.5 text-xs font-mono font-semibold" style={{ color: 'var(--primary)' }}>{r.id}</td>
                  {visibleCols.date && <td className="px-3 py-2.5 text-xs font-mono" style={{ color: 'var(--muted-foreground)' }}>{r.date}</td>}
                  {visibleCols.supplier && <td className="px-3 py-2.5 text-xs font-medium" style={{ color: 'var(--foreground)' }}>{r.supplier}</td>}
                  {visibleCols.deliveryDate && <td className="px-3 py-2.5 text-xs font-mono" style={{ color: 'var(--muted-foreground)' }}>{r.deliveryDate}</td>}
                  {visibleCols.total && <td className="px-3 py-2.5 text-xs font-mono font-semibold text-right" style={{ color: 'var(--foreground)' }}>฿{r.total.toLocaleString()}</td>}
                  {visibleCols.status && (
                    <td className="px-3 py-2.5">
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: statusColors[r.status].bg, color: statusColors[r.status].color }}>
                        {statusColors[r.status].label[lang]}
                      </span>
                    </td>
                  )}
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setForm({ ...r, items: r.items.map((i) => ({ ...i })), customFields: [...r.customFields] })} className="p-1.5 rounded-lg text-xs" style={{ color: 'var(--primary)', backgroundColor: '#eff6ff' }}>✎</button>
                      <button onClick={() => setDeleteId(r.id)} className="p-1.5 rounded-lg text-xs" style={{ color: '#dc2626', backgroundColor: '#fee2e2' }}>✕</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <button onClick={() => setForm(emptyPO())}
        className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-20 w-14 h-14 rounded-full shadow-lg flex items-center justify-center text-2xl text-white font-light"
        style={{ backgroundColor: 'var(--primary)' }}>+</button>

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
          <div className="flex-1 lg:flex-none lg:w-[600px] lg:max-h-[90vh] overflow-y-auto rounded-t-2xl lg:rounded-2xl shadow-2xl flex flex-col" style={{ backgroundColor: 'var(--card)', marginTop: 'auto' }}>
            <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', zIndex: 1 }}>
              <h2 className="font-semibold text-base" style={{ color: 'var(--foreground)' }}>{form.id ? tr('editRecord', lang) : tr('addRecord', lang)}</h2>
              <button onClick={() => setForm(null)} className="w-8 h-8 flex items-center justify-center rounded-full" style={{ color: 'var(--muted-foreground)', backgroundColor: 'var(--muted)' }}>✕</button>
            </div>
            <div className="p-5 space-y-5 flex-1 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="field-label">{tr('date', lang)}</label>
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="field-input" />
                </div>
                <div>
                  <label className="field-label">{tr('deliveryDate', lang)}</label>
                  <input type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} className="field-input" />
                </div>
                <div className="col-span-2">
                  <label className="field-label">{tr('supplier', lang)}</label>
                  <select value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} className="field-input">
                    {SUPPLIERS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="field-label">{tr('paymentTerms', lang)}</label>
                  <input type="text" value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} className="field-input" />
                </div>
                <div>
                  <label className="field-label">{tr('status', lang)}</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PO['status'] })} className="field-input">
                    {PO_STATUSES.map((s) => <option key={s} value={s}>{statusColors[s].label[lang]}</option>)}
                  </select>
                </div>
              </div>
              {/* Items */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--muted-foreground)' }}>{tr('lineItems', lang)}</div>
                <div className="space-y-2">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                      <input type="text" value={item.sku} onChange={(e) => setForm({ ...form, items: form.items.map((it, i) => i === idx ? { ...it, sku: e.target.value } : it) })} placeholder="SKU" className="field-input col-span-2" />
                      <input type="text" value={item.product} onChange={(e) => setForm({ ...form, items: form.items.map((it, i) => i === idx ? { ...it, product: e.target.value } : it) })} placeholder={lang === 'th' ? 'สินค้า' : 'Product'} className="field-input col-span-4" />
                      <input type="number" value={item.qty} onChange={(e) => setForm({ ...form, items: form.items.map((it, i) => i === idx ? { ...it, qty: +e.target.value } : it) })} className="field-input col-span-2 text-center" min={1} />
                      <input type="text" value={item.unit} onChange={(e) => setForm({ ...form, items: form.items.map((it, i) => i === idx ? { ...it, unit: e.target.value } : it) })} placeholder="unit" className="field-input col-span-1" />
                      <input type="number" value={item.unitPrice} onChange={(e) => setForm({ ...form, items: form.items.map((it, i) => i === idx ? { ...it, unitPrice: +e.target.value } : it) })} className="field-input col-span-2 text-right" placeholder="฿" />
                      <button onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })} className="text-red-400 col-span-1 text-center">✕</button>
                    </div>
                  ))}
                  <button onClick={() => setForm({ ...form, items: [...form.items, { sku: '', product: '', qty: 1, unit: 'pcs', unitPrice: 0 }] })}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg" style={{ color: 'var(--primary)', backgroundColor: '#eff6ff' }}>{tr('addItem', lang)}</button>
                </div>
                <div className="flex justify-end pt-2 font-mono font-semibold text-sm" style={{ color: 'var(--foreground)' }}>
                  {lang === 'th' ? 'รวม' : 'Total'}: ฿{calcTotal(form.items).toLocaleString()}
                </div>
              </div>
              {/* Note */}
              <div>
                <label className="field-label">{lang === 'th' ? 'หมายเหตุ' : 'Note'}</label>
                <textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} rows={2} className="field-input resize-none" />
              </div>
              {/* Custom fields */}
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
            <div className="flex gap-3 p-4 border-t sticky bottom-0" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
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
