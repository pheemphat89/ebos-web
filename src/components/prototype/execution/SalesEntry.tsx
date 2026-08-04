"use client";

import { useState } from 'react'
import { type Lang, tr } from '@/lib/i18n'

interface Props { lang: Lang }

interface LineItem { product: string; qty: number; price: number }
interface SaleRecord {
  id: string
  date: string
  customer: string
  phone: string
  email: string
  marketplace: string
  orderId: string
  items: LineItem[]
  address: string
  province: string
  zip: string
  tracking: string
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  total: number
  customFields: { key: string; value: string }[]
}

const MARKETPLACES = ['Walk-in', 'Shopee', 'Lazada', 'LINE OA', 'Grab Food', 'Facebook', 'Other']
const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const

const statusColors = {
  pending: { bg: '#fef9c3', color: '#a16207', label: { en: 'Pending', th: 'รอดำเนินการ' } },
  processing: { bg: '#dbeafe', color: '#1d4ed8', label: { en: 'Processing', th: 'กำลังดำเนินการ' } },
  shipped: { bg: '#e0e7ff', color: '#4f46e5', label: { en: 'Shipped', th: 'จัดส่งแล้ว' } },
  delivered: { bg: '#dcfce7', color: '#15803d', label: { en: 'Delivered', th: 'ส่งถึงแล้ว' } },
  cancelled: { bg: '#fee2e2', color: '#b91c1c', label: { en: 'Cancelled', th: 'ยกเลิก' } },
}

const seed: SaleRecord[] = [
  {
    id: 'S-2847', date: '2025-07-03', customer: 'สมศักดิ์ ทองดี', phone: '081-234-5678',
    email: 'somsak@email.com', marketplace: 'Shopee', orderId: 'SH-884521',
    items: [{ product: 'ชาไทย (ชุด)', qty: 3, price: 120 }, { product: 'กาแฟโบราณ', qty: 2, price: 85 }],
    address: '123 ถ.สุขุมวิท แขวงคลองเตย', province: 'กรุงเทพฯ', zip: '10110',
    tracking: 'TH123456789', status: 'delivered', total: 530, customFields: [],
  },
  {
    id: 'S-2846', date: '2025-07-03', customer: 'มาลี พรมสุข', phone: '089-876-5432',
    email: '', marketplace: 'LINE OA', orderId: 'LN-33291',
    items: [{ product: 'เค้กโฮมเมด', qty: 1, price: 350 }],
    address: '56 ม.3 ต.นิคมพัฒนา', province: 'ระยอง', zip: '21180',
    tracking: '', status: 'pending', total: 350, customFields: [],
  },
  {
    id: 'S-2845', date: '2025-07-02', customer: 'วันชัย สุขสม', phone: '062-111-9999',
    email: 'wanchai@gmail.com', marketplace: 'Lazada', orderId: 'LZ-99123',
    items: [{ product: 'น้ำผลไม้สด', qty: 6, price: 65 }],
    address: '88 ถ.เพชรบุรี', province: 'กรุงเทพฯ', zip: '10400',
    tracking: 'TH987654321', status: 'shipped', total: 390, customFields: [],
  },
]

const ALL_COLS = ['date', 'customer', 'marketplace', 'orderId', 'total', 'status', 'tracking']

const emptyRecord = (): SaleRecord => ({
  id: '', date: new Date().toISOString().slice(0, 10), customer: '', phone: '', email: '',
  marketplace: 'Walk-in', orderId: '', items: [{ product: '', qty: 1, price: 0 }],
  address: '', province: '', zip: '', tracking: '', status: 'pending', total: 0, customFields: [],
})

export default function SalesEntry({ lang }: Props) {
  const [records, setRecords] = useState<SaleRecord[]>(seed)
  const [form, setForm] = useState<SaleRecord | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(Object.fromEntries(ALL_COLS.map((c) => [c, true])))
  const [colMenuOpen, setColMenuOpen] = useState(false)
  const [newField, setNewField] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const filtered = records.filter((r) => {
    const q = search.toLowerCase()
    const matchSearch = !q || r.customer.toLowerCase().includes(q) || r.orderId.toLowerCase().includes(q) || r.id.toLowerCase().includes(q)
    const matchStatus = statusFilter === 'all' || r.status === statusFilter
    return matchSearch && matchStatus
  })

  const totalAmt = filtered.reduce((s, r) => s + r.total, 0)

  const calcTotal = (items: LineItem[]) => items.reduce((s, i) => s + i.qty * i.price, 0)

  const openNew = () => setForm(emptyRecord())
  const openEdit = (r: SaleRecord) => setForm({ ...r, items: r.items.map((i) => ({ ...i })), customFields: r.customFields.map((f) => ({ ...f })) })

  const saveForm = () => {
    if (!form) return
    const total = calcTotal(form.items)
    const record = { ...form, total }
    if (!record.id) record.id = `S-${Date.now().toString().slice(-4)}`
    setRecords((prev) => {
      const idx = prev.findIndex((r) => r.id === record.id)
      return idx >= 0 ? prev.map((r, i) => (i === idx ? record : r)) : [record, ...prev]
    })
    setForm(null)
  }

  const doDelete = () => {
    if (deleteId) setRecords((prev) => prev.filter((r) => r.id !== deleteId))
    setDeleteId(null)
  }

  const updateItem = (idx: number, field: keyof LineItem, value: string | number) => {
    if (!form) return
    const items = form.items.map((it, i) => i === idx ? { ...it, [field]: value } : it)
    setForm({ ...form, items })
  }

  const addCustomField = () => {
    if (!form || !newField.trim()) return
    setForm({ ...form, customFields: [...form.customFields, { key: newField.trim(), value: '' }] })
    setNewField('')
  }

  const colLabel: Record<string, { en: string; th: string }> = {
    date: { en: 'Date', th: 'วันที่' }, customer: { en: 'Customer', th: 'ลูกค้า' },
    marketplace: { en: 'Channel', th: 'ช่องทาง' }, orderId: { en: 'Order ID', th: 'รหัสออเดอร์' },
    total: { en: 'Total', th: 'รวม' }, status: { en: 'Status', th: 'สถานะ' },
    tracking: { en: 'Tracking', th: 'เลขติดตาม' },
  }

  return (
    <div className="space-y-4 pb-24 lg:pb-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h2 className="font-semibold text-base" style={{ color: 'var(--foreground)' }}>{tr('salesEntry', lang)}</h2>
          <p className="text-xs" style={{ color: 'var(--muted-foreground)' }}>
            {filtered.length} {tr('items', lang)} · ฿{totalAmt.toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          {/* Search */}
          <input
            type="text"
            placeholder={tr('search', lang)}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="text-sm px-3 py-2 rounded-lg border outline-none flex-1 sm:w-40"
            style={{ backgroundColor: 'var(--muted)', borderColor: 'var(--border)', color: 'var(--foreground)' }}
          />
          {/* Column toggle */}
          <div className="relative">
            <button
              onClick={() => setColMenuOpen(!colMenuOpen)}
              className="p-2 rounded-lg border text-xs font-medium"
              style={{ backgroundColor: 'var(--muted)', borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}
            >
              ⊞
            </button>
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

      {/* Status filter chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {['all', ...STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className="shrink-0 text-xs px-3 py-1.5 rounded-full font-medium transition-colors"
            style={statusFilter === s
              ? { backgroundColor: 'var(--primary)', color: '#fff' }
              : { backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}
          >
            {s === 'all' ? (lang === 'th' ? 'ทั้งหมด' : 'All') : statusColors[s as keyof typeof statusColors].label[lang]}
          </button>
        ))}
      </div>

      {/* Table — horizontal scroll on mobile */}
      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr style={{ backgroundColor: 'var(--muted)' }}>
                {visibleCols.date && <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.date[lang]}</th>}
                {visibleCols.customer && <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.customer[lang]}</th>}
                {visibleCols.marketplace && <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.marketplace[lang]}</th>}
                {visibleCols.orderId && <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.orderId[lang]}</th>}
                {visibleCols.total && <th className="text-right px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.total[lang]}</th>}
                {visibleCols.status && <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.status[lang]}</th>}
                {visibleCols.tracking && <th className="text-left px-3 py-2.5 text-xs font-semibold" style={{ color: 'var(--muted-foreground)' }}>{colLabel.tracking[lang]}</th>}
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-sm" style={{ color: 'var(--muted-foreground)' }}>{tr('noData', lang)}</td>
                </tr>
              )}
              {filtered.map((r) => (
                <tr key={r.id} className="border-t" style={{ borderColor: 'var(--border)' }}>
                  {visibleCols.date && <td className="px-3 py-2.5 text-xs font-mono" style={{ color: 'var(--muted-foreground)' }}>{r.date}</td>}
                  {visibleCols.customer && (
                    <td className="px-3 py-2.5">
                      <div className="text-xs font-medium" style={{ color: 'var(--foreground)' }}>{r.customer}</div>
                      <div className="text-xs" style={{ color: 'var(--muted-foreground)' }}>{r.phone}</div>
                    </td>
                  )}
                  {visibleCols.marketplace && <td className="px-3 py-2.5 text-xs" style={{ color: 'var(--foreground)' }}>{r.marketplace}</td>}
                  {visibleCols.orderId && <td className="px-3 py-2.5 text-xs font-mono" style={{ color: 'var(--muted-foreground)' }}>{r.orderId}</td>}
                  {visibleCols.total && <td className="px-3 py-2.5 text-xs font-mono font-semibold text-right" style={{ color: 'var(--foreground)' }}>฿{r.total.toLocaleString()}</td>}
                  {visibleCols.status && (
                    <td className="px-3 py-2.5">
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: statusColors[r.status].bg, color: statusColors[r.status].color }}>
                        {statusColors[r.status].label[lang]}
                      </span>
                    </td>
                  )}
                  {visibleCols.tracking && <td className="px-3 py-2.5 text-xs font-mono" style={{ color: 'var(--muted-foreground)' }}>{r.tracking || '—'}</td>}
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-xs" style={{ color: 'var(--primary)', backgroundColor: '#eff6ff' }}>✎</button>
                      <button onClick={() => setDeleteId(r.id)} className="p-1.5 rounded-lg text-xs" style={{ color: '#dc2626', backgroundColor: '#fee2e2' }}>✕</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAB */}
      <button
        onClick={openNew}
        className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-20 w-14 h-14 rounded-full shadow-lg flex items-center justify-center text-2xl text-white font-light"
        style={{ backgroundColor: 'var(--primary)' }}
      >
        +
      </button>

      {/* Delete confirm */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="rounded-2xl p-6 w-full max-w-sm shadow-xl" style={{ backgroundColor: 'var(--card)' }}>
            <h3 className="font-semibold mb-1" style={{ color: 'var(--foreground)' }}>{tr('confirmDelete', lang)}</h3>
            <p className="text-sm mb-4" style={{ color: 'var(--muted-foreground)' }}>{tr('deleteConfirmText', lang)}</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ backgroundColor: 'var(--muted)', color: 'var(--foreground)' }}>{tr('cancel', lang)}</button>
              <button onClick={doDelete} className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white" style={{ backgroundColor: '#dc2626' }}>{tr('delete', lang)}</button>
            </div>
          </div>
        </div>
      )}

      {/* Form modal */}
      {form && (
        <div className="fixed inset-0 z-50 flex flex-col lg:items-center lg:justify-center bg-black/40">
          <div
            className="flex-1 lg:flex-none lg:w-[640px] lg:max-h-[90vh] overflow-y-auto rounded-t-2xl lg:rounded-2xl shadow-2xl flex flex-col"
            style={{ backgroundColor: 'var(--card)', marginTop: 'auto' }}
          >
            {/* Form header */}
            <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', zIndex: 1 }}>
              <h2 className="font-semibold text-base" style={{ color: 'var(--foreground)' }}>
                {form.id ? tr('editRecord', lang) : tr('addRecord', lang)}
              </h2>
              <button onClick={() => setForm(null)} className="w-8 h-8 flex items-center justify-center rounded-full text-lg" style={{ color: 'var(--muted-foreground)', backgroundColor: 'var(--muted)' }}>✕</button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto flex-1">
              {/* Basic info */}
              <Section label={lang === 'th' ? 'ข้อมูลออเดอร์' : 'Order Info'}>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={tr('date', lang)}>
                    <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="field-input" />
                  </Field>
                  <Field label={tr('marketplace', lang)}>
                    <select value={form.marketplace} onChange={(e) => setForm({ ...form, marketplace: e.target.value })} className="field-input">
                      {MARKETPLACES.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </Field>
                  <Field label={tr('orderId', lang)} span>
                    <input type="text" value={form.orderId} onChange={(e) => setForm({ ...form, orderId: e.target.value })} className="field-input" placeholder="SH-XXXXXX" />
                  </Field>
                </div>
              </Section>

              {/* Customer */}
              <Section label={lang === 'th' ? 'ข้อมูลลูกค้า' : 'Customer'}>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={tr('customer', lang)} span>
                    <input type="text" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} className="field-input" />
                  </Field>
                  <Field label={tr('phone', lang)}>
                    <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="field-input" />
                  </Field>
                  <Field label={tr('email', lang)}>
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="field-input" />
                  </Field>
                </div>
              </Section>

              {/* Shipping */}
              <Section label={lang === 'th' ? 'ที่อยู่จัดส่ง' : 'Shipping'}>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={tr('shippingAddr', lang)} span>
                    <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="field-input" />
                  </Field>
                  <Field label={tr('province', lang)}>
                    <input type="text" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} className="field-input" />
                  </Field>
                  <Field label={tr('zip', lang)}>
                    <input type="text" value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} className="field-input" maxLength={5} />
                  </Field>
                  <Field label={tr('tracking', lang)} span>
                    <input type="text" value={form.tracking} onChange={(e) => setForm({ ...form, tracking: e.target.value })} className="field-input" />
                  </Field>
                </div>
              </Section>

              {/* Line Items */}
              <Section label={lang === 'th' ? 'รายการสินค้า' : 'Items'}>
                <div className="space-y-2">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <input type="text" value={item.product} onChange={(e) => updateItem(idx, 'product', e.target.value)} placeholder={lang === 'th' ? 'ชื่อสินค้า' : 'Product name'} className="field-input flex-1" />
                      <input type="number" value={item.qty} onChange={(e) => updateItem(idx, 'qty', +e.target.value)} className="field-input w-16 text-center" min={1} />
                      <input type="number" value={item.price} onChange={(e) => updateItem(idx, 'price', +e.target.value)} className="field-input w-24 text-right" placeholder="฿" />
                      <button onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })} className="text-red-400 p-1 shrink-0">✕</button>
                    </div>
                  ))}
                  <button onClick={() => setForm({ ...form, items: [...form.items, { product: '', qty: 1, price: 0 }] })}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg" style={{ color: 'var(--primary)', backgroundColor: '#eff6ff' }}>
                    {tr('addItem', lang)}
                  </button>
                </div>
                <div className="flex justify-end pt-2 font-mono font-semibold text-sm" style={{ color: 'var(--foreground)' }}>
                  {lang === 'th' ? 'รวม' : 'Total'}: ฿{calcTotal(form.items).toLocaleString()}
                </div>
              </Section>

              {/* Status */}
              <Section label={tr('status', lang)}>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <button key={s} onClick={() => setForm({ ...form, status: s })}
                      className="text-xs px-3 py-1.5 rounded-full font-medium transition-all"
                      style={form.status === s
                        ? { backgroundColor: statusColors[s].color, color: '#fff' }
                        : { backgroundColor: statusColors[s].bg, color: statusColors[s].color }}>
                      {statusColors[s].label[lang]}
                    </button>
                  ))}
                </div>
              </Section>

              {/* Custom fields */}
              {form.customFields.length > 0 && (
                <Section label={lang === 'th' ? 'ฟิลด์เพิ่มเติม' : 'Custom Fields'}>
                  <div className="space-y-2">
                    {form.customFields.map((f, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <input type="text" value={f.key} onChange={(e) => setForm({ ...form, customFields: form.customFields.map((cf, i) => i === idx ? { ...cf, key: e.target.value } : cf) })} className="field-input w-32" placeholder={tr('fieldName', lang)} />
                        <input type="text" value={f.value} onChange={(e) => setForm({ ...form, customFields: form.customFields.map((cf, i) => i === idx ? { ...cf, value: e.target.value } : cf) })} className="field-input flex-1" placeholder={tr('fieldValue', lang)} />
                        <button onClick={() => setForm({ ...form, customFields: form.customFields.filter((_, i) => i !== idx) })} className="text-red-400 p-1">✕</button>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              {/* Add custom field */}
              <div className="flex gap-2">
                <input type="text" value={newField} onChange={(e) => setNewField(e.target.value)} placeholder={tr('fieldName', lang)} className="field-input flex-1" onKeyDown={(e) => e.key === 'Enter' && addCustomField()} />
                <button onClick={addCustomField} className="text-xs px-3 py-2 rounded-lg font-medium" style={{ backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>
                  {tr('addField', lang)}
                </button>
              </div>
            </div>

            {/* Save bar */}
            <div className="flex gap-3 p-4 border-t sticky bottom-0" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
              <button onClick={() => setForm(null)} className="flex-1 py-3 rounded-xl text-sm font-medium" style={{ backgroundColor: 'var(--muted)', color: 'var(--foreground)' }}>{tr('cancel', lang)}</button>
              <button onClick={saveForm} className="flex-1 py-3 rounded-xl text-sm font-semibold text-white" style={{ backgroundColor: 'var(--primary)' }}>{tr('save', lang)}</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .field-input {
          width: 100%;
          padding: 8px 12px;
          border-radius: 8px;
          border: 1px solid var(--border);
          background-color: var(--muted);
          color: var(--foreground);
          font-size: 13px;
          outline: none;
        }
        .field-input:focus { border-color: var(--primary); }
      `}</style>
    </div>
  )
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--muted-foreground)' }}>{label}</div>
      {children}
    </div>
  )
}

function Field({ label, children, span }: { label: string; children: React.ReactNode; span?: boolean }) {
  return (
    <div className={span ? 'col-span-2' : ''}>
      <label className="block text-xs mb-1 font-medium" style={{ color: 'var(--muted-foreground)' }}>{label}</label>
      {children}
    </div>
  )
}
