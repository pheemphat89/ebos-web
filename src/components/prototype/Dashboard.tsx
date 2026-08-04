"use client";

import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { type Lang, tr } from '@/lib/i18n'

interface Props { lang: Lang }

const revenueData = [
  { month: 'ม.ค./Jan', revenue: 285000, expenses: 198000 },
  { month: 'ก.พ./Feb', revenue: 320000, expenses: 210000 },
  { month: 'มี.ค./Mar', revenue: 298000, expenses: 195000 },
  { month: 'เม.ย./Apr', revenue: 410000, expenses: 240000 },
  { month: 'พ.ค./May', revenue: 375000, expenses: 225000 },
  { month: 'มิ.ย./Jun', revenue: 445000, expenses: 260000 },
  { month: 'ก.ค./Jul', revenue: 512000, expenses: 285000 },
]

const recentOrders = [
  { id: '#ORD-2847', customer: 'Somsak T.', amount: 3850, status: 'paid', date: '3 ก.ค./Jul' },
  { id: '#ORD-2846', customer: 'Malee P.', amount: 1200, status: 'pending', date: '3 ก.ค./Jul' },
  { id: '#ORD-2845', customer: 'Wanchai S.', amount: 5600, status: 'paid', date: '2 ก.ค./Jul' },
  { id: '#ORD-2844', customer: 'Ratana B.', amount: 890, status: 'cancelled', date: '2 ก.ค./Jul' },
  { id: '#ORD-2843', customer: 'Pornpan W.', amount: 2340, status: 'paid', date: '1 ก.ค./Jul' },
]

const statusStyle: Record<string, { bg: string; color: string; label: Record<Lang, string> }> = {
  paid: { bg: '#dcfce7', color: '#15803d', label: { en: 'Paid', th: 'ชำระแล้ว' } },
  pending: { bg: '#fef9c3', color: '#a16207', label: { en: 'Pending', th: 'รอดำเนินการ' } },
  cancelled: { bg: '#fee2e2', color: '#b91c1c', label: { en: 'Cancelled', th: 'ยกเลิก' } },
}

const kpis = [
  { key: 'totalRevenue', value: '฿512,400', change: '+14.2%', positive: true, sub: 'vsLastMonth', color: '#0284c7', bg: '#eff6ff', icon: '↑' },
  { key: 'totalOrders', value: '4,218', change: '+8.7%', positive: true, sub: 'vsLastMonth', color: '#059669', bg: '#f0fdf4', icon: '≡' },
  { key: 'totalExpenses', value: '฿285,000', change: '+5.1%', positive: false, sub: 'vsLastMonth', color: '#d97706', bg: '#fffbeb', icon: '↓' },
  { key: 'netProfit', value: '฿227,400', change: '+22.4%', positive: true, sub: 'vsLastMonth', color: '#7c3aed', bg: '#f5f3ff', icon: '◎' },
]

export default function Dashboard({ lang }: Props) {
  const topProductsEn = ['Thai Tea (Set)', 'Traditional Coffee', 'Toast Set', 'Fresh Juice', 'Homemade Cake']
  const topProductsTh = ['ชาไทย (ชุด)', 'กาแฟโบราณ', 'ขนมปังปิ้ง', 'น้ำผลไม้สด', 'เค้กโฮมเมด']
  const topProductsRevenue = [182500, 148200, 96800, 84300, 71500]
  const products = (lang === 'th' ? topProductsTh : topProductsEn).map((name, i) => ({
    name, revenue: topProductsRevenue[i], units: [1420, 1180, 890, 760, 520][i],
  }))

  const expenseNamesTh = ['วัตถุดิบ', 'แรงงาน', 'ค่าเช่า', 'การตลาด', 'อื่นๆ']
  const expenseNamesEn = ['Raw Materials', 'Labor', 'Rent', 'Marketing', 'Others']
  const expenseColors = ['#0284c7', '#059669', '#7c3aed', '#d97706', '#64748b']
  const expenseValues = [38, 28, 18, 10, 6]
  const expenses = (lang === 'th' ? expenseNamesTh : expenseNamesEn).map((name, i) => ({
    name, value: expenseValues[i], color: expenseColors[i],
  }))

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.key} className="rounded-xl p-4 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-base font-bold" style={{ backgroundColor: kpi.bg, color: kpi.color }}>
                {kpi.icon}
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: kpi.positive ? '#dcfce7' : '#fee2e2', color: kpi.positive ? '#15803d' : '#b91c1c' }}>
                {kpi.change}
              </span>
            </div>
            <div className="font-mono text-xl font-semibold" style={{ color: 'var(--foreground)' }}>{kpi.value}</div>
            <div className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>{tr(kpi.key, lang)}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--muted-foreground)', opacity: 0.7 }}>{tr(kpi.sub, lang)}</div>
          </div>
        ))}
      </div>

      {/* Revenue Chart + Expense Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl p-5 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{tr('revenueOverview', lang)}</h3>
            <span className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: 'var(--muted)', color: 'var(--muted-foreground)' }}>{tr('thisMonth', lang)}</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenueData} margin={{ top: 4, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0284c7" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d97706" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: unknown) => [`฿${Number(v).toLocaleString()}`, '']} contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
              <Area type="monotone" dataKey="revenue" stroke="#0284c7" strokeWidth={2} fill="url(#revGrad)" name={tr('revenue', lang)} />
              <Area type="monotone" dataKey="expenses" stroke="#d97706" strokeWidth={2} fill="url(#expGrad)" name={tr('expense', lang)} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl p-5 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--foreground)' }}>{tr('expenseBreakdown', lang)}</h3>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={expenses} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2} dataKey="value">
                {expenses.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v: unknown) => [`${v}%`, '']} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {expenses.map((e, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: e.color }} />
                  <span style={{ color: 'var(--muted-foreground)' }}>{e.name}</span>
                </div>
                <span className="font-mono font-medium" style={{ color: 'var(--foreground)' }}>{e.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Products + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl p-5 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{tr('topProducts', lang)}</h3>
            <button className="text-xs" style={{ color: 'var(--primary)' }}>{tr('viewAll', lang)}</button>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={products} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} width={80} />
              <Tooltip formatter={(v: unknown) => [`฿${Number(v).toLocaleString()}`, tr('revenue', lang)]} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="revenue" fill="#0284c7" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl p-5 border" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>{tr('recentOrders', lang)}</h3>
            <button className="text-xs" style={{ color: 'var(--primary)' }}>{tr('viewAll', lang)}</button>
          </div>
          <div className="space-y-2">
            {recentOrders.map((order) => (
              <div key={order.id} className="flex items-center justify-between py-1.5 border-b last:border-b-0" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-semibold shrink-0" style={{ color: 'var(--muted-foreground)' }}>
                    {order.customer[0]}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate" style={{ color: 'var(--foreground)' }}>{order.customer}</div>
                    <div className="text-xs font-mono" style={{ color: 'var(--muted-foreground)' }}>{order.id}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs px-1.5 py-0.5 rounded-full font-medium" style={{ backgroundColor: statusStyle[order.status].bg, color: statusStyle[order.status].color }}>
                    {statusStyle[order.status].label[lang]}
                  </span>
                  <span className="font-mono text-xs font-semibold" style={{ color: 'var(--foreground)' }}>
                    ฿{order.amount.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
