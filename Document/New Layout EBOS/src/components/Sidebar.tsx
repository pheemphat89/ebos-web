import { type Lang, tr } from '../i18n'

export type NavPage =
  | 'dashboard' | 'analysis' | 'report' | 'aiAgents'
  | 'sales' | 'purchase' | 'finance' | 'inventory'
  | 'dataSetup' | 'settings'
  | 'salesEntry' | 'poEntry' | 'arApEntry'
  | 'pnlReport' | 'psiReport'
  | 'budgetForecast'

interface NavItem { id: NavPage; icon: string; labelKey: string; group: string }

const navItems: NavItem[] = [
  { id: 'dashboard', icon: '⊞', labelKey: 'dashboard', group: 'overview' },
  { id: 'analysis', icon: '◈', labelKey: 'analysis', group: 'overview' },
  { id: 'aiAgents', icon: '✦', labelKey: 'aiAgents', group: 'overview' },
  { id: 'salesEntry', icon: '✎', labelKey: 'salesEntry', group: 'execution' },
  { id: 'poEntry', icon: '⊕', labelKey: 'poEntry', group: 'execution' },
  { id: 'arApEntry', icon: '⇄', labelKey: 'arApEntry', group: 'execution' },
  { id: 'pnlReport', icon: '≣', labelKey: 'pnlReport', group: 'reports' },
  { id: 'psiReport', icon: '▦', labelKey: 'psiReport', group: 'reports' },
  { id: 'budgetForecast', icon: '◫', labelKey: 'budgetForecast', group: 'planning' },
  { id: 'sales', icon: '↑', labelKey: 'sales', group: 'ops' },
  { id: 'finance', icon: '◎', labelKey: 'finance', group: 'ops' },
  { id: 'inventory', icon: '▣', labelKey: 'inventory2', group: 'ops' },
  { id: 'dataSetup', icon: '⊗', labelKey: 'dataSetup', group: 'config' },
  { id: 'settings', icon: '⚙', labelKey: 'settings', group: 'config' },
]

const groupLabels: Record<string, Record<Lang, string>> = {
  overview: { en: 'Overview', th: 'ภาพรวม' },
  execution: { en: 'Execution', th: 'บันทึกข้อมูล' },
  reports: { en: 'Reports', th: 'รายงาน' },
  planning: { en: 'Planning', th: 'การวางแผน' },
  ops: { en: 'Operations', th: 'การดำเนินงาน' },
  config: { en: 'Configuration', th: 'การกำหนดค่า' },
}

interface SidebarProps {
  page: NavPage
  lang: Lang
  collapsed: boolean
  mobileOpen: boolean
  onNavigate: (page: NavPage) => void
  onClose: () => void
}

export default function Sidebar({ page, lang, collapsed, mobileOpen, onNavigate, onClose }: SidebarProps) {
  const groups = ['overview', 'execution', 'reports', 'planning', 'ops', 'config']

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={onClose} />
      )}
      <aside
        style={{ backgroundColor: 'var(--sidebar-bg)' }}
        className={[
          'fixed top-0 left-0 h-full z-40 flex flex-col transition-all duration-300',
          collapsed ? 'w-16' : 'w-60',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:translate-x-0 lg:relative lg:flex',
        ].join(' ')}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ backgroundColor: 'var(--primary)' }}>
            S
          </div>
          {!collapsed && (
            <div>
              <div className="text-white font-semibold text-sm leading-tight">SmartBiz</div>
              <div className="text-xs" style={{ color: 'var(--sidebar-text)', opacity: 0.6 }}>
                {lang === 'en' ? 'Analytics' : 'แอนาลิติกส์'}
              </div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3">
          {groups.map((group) => {
            const items = navItems.filter((n) => n.group === group)
            return (
              <div key={group} className="mb-1">
                {!collapsed && (
                  <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--sidebar-text)', opacity: 0.4 }}>
                    {groupLabels[group][lang]}
                  </div>
                )}
                {items.map((item) => {
                  const active = page === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => { onNavigate(item.id); onClose() }}
                      title={collapsed ? tr(item.labelKey, lang) : undefined}
                      className="flex items-center gap-3 py-2 text-sm transition-all duration-150"
                      style={{
                        color: active ? '#ffffff' : 'var(--sidebar-text)',
                        backgroundColor: active ? 'var(--primary)' : undefined,
                        borderRadius: 6,
                        margin: '1px 8px',
                        paddingLeft: collapsed ? 0 : 12,
                        paddingRight: 12,
                        width: collapsed ? 40 : 'calc(100% - 16px)',
                        justifyContent: collapsed ? 'center' : undefined,
                      }}
                    >
                      <span className="text-sm shrink-0 w-5 text-center">{item.icon}</span>
                      {!collapsed && <span className="text-sm">{tr(item.labelKey, lang)}</span>}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {/* User */}
        <div className="p-3 border-t border-white/10">
          {!collapsed ? (
            <div className="flex items-center gap-2 px-2 py-1.5">
              <div className="w-7 h-7 rounded-full bg-sky-500 flex items-center justify-center text-white text-xs font-semibold shrink-0">N</div>
              <div className="flex-1 min-w-0">
                <div className="text-white text-xs font-medium truncate">Nattaporn K.</div>
                <div className="text-xs truncate" style={{ color: 'var(--sidebar-text)', opacity: 0.5 }}>{lang === 'en' ? 'Owner' : 'เจ้าของกิจการ'}</div>
              </div>
            </div>
          ) : (
            <div className="flex justify-center">
              <div className="w-7 h-7 rounded-full bg-sky-500 flex items-center justify-center text-white text-xs font-semibold">N</div>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
