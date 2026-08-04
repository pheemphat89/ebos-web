import { useState, type ReactNode } from 'react'
import { type Lang, tr } from '../i18n'
import { type NavPage } from './Sidebar'

interface BottomNavProps {
  page: NavPage
  lang: Lang
  onNavigate: (page: NavPage) => void
}

type TabId = NavPage | '__more__'

const tabs: { id: TabId; icon: (p: { active: boolean }) => ReactNode; labelKey: string }[] = [
  { id: 'dashboard', icon: HomeIcon, labelKey: 'home' },
  { id: 'salesEntry', icon: PenIcon, labelKey: 'execute' },
  { id: 'pnlReport', icon: ChartIcon, labelKey: 'reports' },
  { id: 'budgetForecast', icon: PlanIcon, labelKey: 'plan' },
  { id: '__more__', icon: MoreIcon, labelKey: 'more' },
]

const morePages: { id: NavPage; labelKey: string }[] = [
  { id: 'analysis', labelKey: 'analysis' },
  { id: 'aiAgents', labelKey: 'aiAgents' },
  { id: 'poEntry', labelKey: 'poEntry' },
  { id: 'arApEntry', labelKey: 'arApEntry' },
  { id: 'psiReport', labelKey: 'psiReport' },
  { id: 'sales', labelKey: 'sales' },
  { id: 'finance', labelKey: 'finance' },
  { id: 'inventory', labelKey: 'inventory2' },
  { id: 'dataSetup', labelKey: 'dataSetup' },
  { id: 'settings', labelKey: 'settings' },
]

export default function BottomNav({ page, lang, onNavigate }: BottomNavProps) {
  const [moreOpen, setMoreOpen] = useState(false)

  const activeTab: TabId = tabs.find((t) => t.id === page)?.id ?? (morePages.find((m) => m.id === page) ? '__more__' : 'dashboard')

  const handleTab = (id: TabId) => {
    if (id === '__more__') { setMoreOpen(true); return }
    onNavigate(id as NavPage)
  }

  return (
    <>
      {/* Bottom nav bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 flex border-t lg:hidden"
        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => handleTab(tab.id)}
              className="flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-colors"
              style={{ color: isActive ? 'var(--primary)' : 'var(--muted-foreground)' }}
            >
              <tab.icon active={isActive} />
              <span className="text-[10px] font-medium leading-tight">{tr(tab.labelKey, lang)}</span>
            </button>
          )
        })}
      </nav>

      {/* More sheet overlay */}
      {moreOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMoreOpen(false)} />
          <div
            className="fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl p-4 lg:hidden"
            style={{ backgroundColor: 'var(--card)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)' }}
          >
            <div className="w-10 h-1 rounded-full mx-auto mb-4" style={{ backgroundColor: 'var(--border)' }} />
            <div className="grid grid-cols-3 gap-2">
              {morePages.map((m) => (
                <button
                  key={m.id}
                  onClick={() => { onNavigate(m.id); setMoreOpen(false) }}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl text-center"
                  style={{
                    backgroundColor: page === m.id ? '#eff6ff' : 'var(--muted)',
                    color: page === m.id ? 'var(--primary)' : 'var(--foreground)',
                  }}
                >
                  <span className="text-xs font-medium leading-tight">{tr(m.labelKey, lang)}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  )
}

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M3 9.5L10 3l7 6.5V17a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z"
        stroke="currentColor" strokeWidth={active ? 2 : 1.5} fill={active ? 'currentColor' : 'none'} fillOpacity={0.15} strokeLinejoin="round" />
      <path d="M7 18v-6h6v6" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  )
}

function PenIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect x="3" y="14" width="14" height="2" rx="1" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.5} />
      <path d="M5 13l8-8 2 2-8 8H5v-2z" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" fill={active ? 'currentColor' : 'none'} fillOpacity={0.15} />
    </svg>
  )
}

function ChartIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect x="3" y="11" width="3" height="6" rx="1" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.5} />
      <rect x="8.5" y="7" width="3" height="10" rx="1" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.5} />
      <rect x="14" y="4" width="3" height="13" rx="1" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  )
}

function PlanIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect x="3" y="3" width="14" height="14" rx="2" stroke="currentColor" strokeWidth={1.5} fill={active ? 'currentColor' : 'none'} fillOpacity={0.1} />
      <path d="M7 3v3M13 3v3M3 9h14" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
      <path d="M7 13h2M11 13h2M7 16h2" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  )
}

function MoreIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="5" cy="10" r="1.5" fill="currentColor" />
      <circle cx="10" cy="10" r="1.5" fill="currentColor" />
      <circle cx="15" cy="10" r="1.5" fill="currentColor" />
    </svg>
  )
}
