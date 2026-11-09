import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Activity, ChevronLeft, Globe, GraduationCap, KeyRound, LayoutGrid, MessageSquare, Scale, ShieldCheck, Target, User as UserIcon, Users, type LucideIcon } from 'lucide-react';
import { User, UserRole } from '../../types';
import { dashboardNavigationItems, isDashboardNavActive, type DashboardNavItem, type DashboardTab } from '../../lib/dashboardRouting';
import { useTranslation } from 'react-i18next';

export type AdminSubTab = 'metrics' | 'users' | 'disclosures' | 'projects' | 'news' | 'logs' | 'decisions';

const icons: Record<DashboardNavItem['id'], LucideIcon> = {
  overview: LayoutGrid, users: Users, projects: ShieldCheck, disclosures: ShieldCheck,
  matches: Target, messages: MessageSquare, profile: UserIcon, decisions: Scale,
  news: Globe, audit: Activity, tto: Scale, access: KeyRound,
};

interface MobileNavProps {
  role: UserRole | string;
  activeTab: DashboardTab;
  setActiveTab: (tab: DashboardTab) => void;
  unreadCount: number;
  onNavigate: (path: string) => void;
}

export function MobileNav({ role, unreadCount, onNavigate }: MobileNavProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const ref = useRef<HTMLElement>(null);
  const items = dashboardNavigationItems(role);
  const compact = items.length <= 5;
  useEffect(() => {
    if (!compact) ref.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [pathname, compact]);
  return <nav ref={ref} aria-label="Dashboard navigation" className="fixed bottom-0 left-0 right-0 z-40 flex w-full items-stretch gap-1 overflow-x-auto border-t border-slate-200 bg-white px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.04)] lg:hidden">
    {items.map(item => {
      const Icon = icons[item.id];
      const active = isDashboardNavActive(pathname, item.path);
      return <button type="button" key={item.path} aria-current={active ? 'page' : undefined} aria-label={t(item.labelKey)} title={t(item.labelKey)} onClick={() => onNavigate(item.path)} className={`relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 ${compact ? 'min-w-0 flex-1 basis-0' : 'w-20 shrink-0'} ${active ? 'bg-teal-50 text-ug-navy' : 'text-slate-600 hover:bg-slate-50'}`}>
        <span className="relative"><Icon size={20} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />{item.id === 'messages' && unreadCount > 0 && <span aria-label={`${unreadCount} unread messages`} className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ug-teal px-1 text-[10px] font-semibold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>}</span>
        <span className={`block w-full truncate text-[11px] tracking-tight ${active ? 'font-semibold' : 'font-medium'}`}>{t(item.labelKey)}</span>
      </button>;
    })}
  </nav>;
}

interface DashboardSidebarProps {
  activeTab: DashboardTab;
  setActiveTab: (tab: DashboardTab) => void;
  role: UserRole | string;
  user: User | null;
  adminSubTab: AdminSubTab;
  setAdminSubTab: (tab: AdminSubTab) => void;
  onNavigate: (path: string) => void;
  activePath: string;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

export function DashboardSidebar({ role, onNavigate, activePath, isCollapsed, setIsCollapsed }: DashboardSidebarProps) {
  const { t } = useTranslation();
  const items = dashboardNavigationItems(role);
  const title = role === UserRole.SuperAdmin ? 'SUPER ADMIN' : role === UserRole.TtoIpAdmin ? 'TTO/IP ADMIN' : role === UserRole.Student ? t('auth.roles.student').toUpperCase() : role === UserRole.Investor ? t('auth.roles.investor').toUpperCase() : role === UserRole.IndustryPartner ? t('auth.roles.partner').toUpperCase() : t('auth.roles.researcher').toUpperCase();
  return <aside className={`relative hidden h-full shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] motion-reduce:transition-none lg:flex ${isCollapsed ? 'w-20 p-3' : 'w-64 p-6'}`}>
    <button type="button" onClick={() => setIsCollapsed(!isCollapsed)} aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'} aria-expanded={!isCollapsed} className="absolute -right-5 top-1/2 z-50 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-ug-navy shadow-sm hover:bg-slate-50"><ChevronLeft size={18} className={isCollapsed ? 'rotate-180' : ''} aria-hidden="true" /></button>
    <div className={`mb-7 flex items-center gap-3 ${isCollapsed ? 'justify-center' : 'px-3'}`}><span className="shrink-0 rounded-xl bg-ug-navy p-2 text-white"><GraduationCap size={20} aria-hidden="true" /></span>{!isCollapsed && <h2 className="text-sm font-bold leading-tight tracking-wide text-ug-navy">{title}<br /><span className="text-ug-teal">PORTAL</span></h2>}</div>
    <nav aria-label="Dashboard navigation" className="min-h-0 flex-1 space-y-1 overflow-y-auto">
      {items.map(item => {
        const Icon = icons[item.id];
        const active = isDashboardNavActive(activePath, item.path);
        return <button type="button" key={item.path} onClick={() => onNavigate(item.path)} aria-current={active ? 'page' : undefined} aria-label={t(item.labelKey)} title={isCollapsed ? t(item.labelKey) : undefined} className={`flex min-h-11 w-full items-center rounded-xl text-left transition-colors ${isCollapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'} ${active ? 'bg-ug-navy text-white' : 'text-slate-600 hover:bg-slate-50 hover:text-ug-navy'}`}><Icon size={18} className="shrink-0" aria-hidden="true" />{!isCollapsed && <span className="text-sm font-medium">{t(item.labelKey)}</span>}</button>;
      })}
    </nav>
  </aside>;
}
