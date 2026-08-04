import { useState } from 'react'
import Sidebar, { type NavPage } from './components/Sidebar'
import BottomNav from './components/BottomNav'
import Dashboard from './components/Dashboard'
import { SalesView, FinanceView, InventoryView, AIAgentsView, PlaceholderView } from './components/PageViews'
import SalesEntry from './components/execution/SalesEntry'
import POEntry from './components/execution/POEntry'
import ARAPEntry from './components/execution/ARAPEntry'
import PnLReport from './components/reports/PnLReport'
import PSIReport from './components/reports/PSIReport'
import BudgetForecast from './components/planning/BudgetForecast'
import { type Lang, tr } from './i18n'

export default function App() {
  const [page, setPage] = useState<NavPage>('dashboard')
  const [lang, setLang] = useState<Lang>('th')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const pageTitles: Partial<Record<NavPage, string>> = {
    dashboard: tr('dashboard', lang),
    analysis: tr('analysis', lang),
    report: tr('report', lang),
    aiAgents: tr('aiAgents', lang),
    sales: tr('sales', lang),
    purchase: tr('purchase', lang),
    finance: tr('finance', lang),
    inventory: tr('inventory2', lang),
    dataSetup: tr('dataSetup', lang),
    settings: tr('settings', lang),
    salesEntry: tr('salesEntry', lang),
    poEntry: tr('poEntry', lang),
    arApEntry: tr('arApEntry', lang),
    pnlReport: tr('pnlReport', lang),
    psiReport: tr('psiReport', lang),
    budgetForecast: tr('budgetForecast', lang),
  }

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <Dashboard lang={lang} />
      case 'sales': return <SalesView lang={lang} />
      case 'finance': return <FinanceView lang={lang} />
      case 'inventory': return <InventoryView lang={lang} />
      case 'aiAgents': return <AIAgentsView lang={lang} />
      case 'salesEntry': return <SalesEntry lang={lang} />
      case 'poEntry': return <POEntry lang={lang} />
      case 'arApEntry': return <ARAPEntry lang={lang} />
      case 'pnlReport': return <PnLReport lang={lang} />
      case 'psiReport': return <PSIReport lang={lang} />
      case 'budgetForecast': return <BudgetForecast lang={lang} />
      default: return <PlaceholderView lang={lang} pageKey={page} />
    }
  }

  const title = pageTitles[page] ?? page

  return (
    <div className="flex h-dvh overflow-hidden" style={{ backgroundColor: 'var(--background)' }}>
      {/* Sidebar — desktop only */}
      <Sidebar
        page={page}
        lang={lang}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileOpen}
        onNavigate={setPage}
        onClose={() => setMobileOpen(false)}
      />

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header
          className="h-14 flex items-center justify-between px-4 border-b shrink-0"
          style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2.5">
            {/* Mobile hamburger */}
            <button
              className="lg:hidden p-2 rounded-lg"
              style={{ color: 'var(--muted-foreground)' }}
              onClick={() => setMobileOpen(true)}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <rect x="2" y="4" width="14" height="1.5" rx="0.75" fill="currentColor"/>
                <rect x="2" y="8.25" width="14" height="1.5" rx="0.75" fill="currentColor"/>
                <rect x="2" y="12.5" width="14" height="1.5" rx="0.75" fill="currentColor"/>
              </svg>
            </button>
            {/* Desktop collapse */}
            <button
              className="hidden lg:flex p-1.5 rounded-lg"
              style={{ color: 'var(--muted-foreground)' }}
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="1" y="3" width="14" height="1.4" rx="0.7" fill="currentColor"/>
                <rect x="1" y="7.3" width="14" height="1.4" rx="0.7" fill="currentColor"/>
                <rect x="1" y="11.6" width="14" height="1.4" rx="0.7" fill="currentColor"/>
              </svg>
            </button>

            <div>
              <h1 className="font-semibold text-sm leading-tight" style={{ color: 'var(--foreground)' }}>{title}</h1>
              <p className="text-[11px] hidden sm:block" style={{ color: 'var(--muted-foreground)' }}>
                {lang === 'th' ? '3 ก.ค. 2568' : '3 Jul 2025'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative hidden sm:flex items-center">
              <svg className="absolute left-2.5 w-3.5 h-3.5" style={{ color: 'var(--muted-foreground)' }} viewBox="0 0 16 16" fill="none">
                <circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              <input
                type="text"
                placeholder={tr('searchPlaceholder', lang)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border outline-none w-36 focus:w-48 transition-all"
                style={{ backgroundColor: 'var(--muted)', borderColor: 'var(--border)', color: 'var(--foreground)' }}
              />
            </div>

            {/* Language toggle */}
            <button
              onClick={() => setLang(lang === 'en' ? 'th' : 'en')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
              style={{ backgroundColor: 'var(--muted)', borderColor: 'var(--border)', color: 'var(--foreground)' }}
            >
              <span>{lang === 'en' ? '🇹🇭' : '🇬🇧'}</span>
              <span className="hidden sm:inline">{lang === 'en' ? 'ภาษาไทย' : 'English'}</span>
            </button>

            {/* Bell */}
            <button className="relative p-2 rounded-lg border" style={{ backgroundColor: 'var(--muted)', borderColor: 'var(--border)', color: 'var(--muted-foreground)' }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 1a5 5 0 0 1 5 5v2.5l1 1.5H2l1-1.5V6a5 5 0 0 1 5-5z" stroke="currentColor" strokeWidth="1.4"/>
                <path d="M6.5 13a1.5 1.5 0 0 0 3 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-red-500" />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {page === 'dashboard' && (
            <div className="mb-5">
              <h2 className="font-semibold text-lg" style={{ color: 'var(--foreground)' }}>
                {tr('goodMorning', lang)}, Nattaporn 👋
              </h2>
              <p className="text-sm mt-0.5" style={{ color: 'var(--muted-foreground)' }}>
                {lang === 'th' ? 'นี่คือภาพรวมธุรกิจของคุณในเดือนกรกฎาคม 2568' : "Here's your business overview for July 2025"}
              </p>
            </div>
          )}
          {renderPage()}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <BottomNav page={page} lang={lang} onNavigate={setPage} />
    </div>
  )
}
