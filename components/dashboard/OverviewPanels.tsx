import type { ReactNode } from 'react';
import { AlertCircle, ArrowRight, Check, Clock, FileText, MessageSquare, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Project, User } from '../../types';
import { SectionTitle } from './DashboardPrimitives';
import { disclosureWorkspacePath } from '../../lib/workspaceLinks';

export type ProjectOverviewFilter = 'all' | 'published' | 'review' | 'attention';

export const requiresAttention = (project: Project) =>
  project.disclosure_status === 'Documents Requested' || project.disclosure_status === 'Edits Requested';

export const isUnderReview = (project: Project) =>
  ['Submitted', 'Pending Review', 'Under Re-Review'].includes(project.disclosure_status || 'Submitted');

const timestamp = (value?: string) => {
  const time = value ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? time : 0;
};

export const projectLastUpdated = (project: Project) => Math.max(
  timestamp(project.created_at),
  ...(project.disclosure_timeline || []).map(event => timestamp(event.timestamp)),
);

export const overviewDate = (value?: string) => timestamp(value)
  ? new Date(value!).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  : 'Date unavailable';

export function OverviewPanel({ title, subtitle, action, children, className = '' }: {
  title: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return <section className={`min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 xl:p-6 ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
      <SectionTitle title={title} subtitle={subtitle} />
      {action}
    </div>
    {children}
  </section>;
}

export function OverviewWelcome({ user, onCreate, actionLabel }: { user: User | null; onCreate: () => void; actionLabel: string }) {
  return <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div className="min-w-0">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ug-teal">Your research at a glance</p>
      <h1 className="break-words text-2xl font-bold tracking-tight text-ug-navy sm:text-3xl">Welcome back{user?.name ? `, ${user.name}` : ''}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">Track your disclosures, respond to requests, and move your research forward.</p>
    </div>
    <button type="button" onClick={onCreate} className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-ug-teal px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-ug-navy sm:w-auto">
      <Plus size={18} aria-hidden="true" />{actionLabel}
    </button>
  </header>;
}

export function OverviewMetrics({ projects, pendingCount, selected, onSelect, onPending }: {
  projects: Project[]; pendingCount: number; selected: ProjectOverviewFilter;
  onSelect: (filter: ProjectOverviewFilter) => void; onPending: () => void;
}) {
  const metrics = [
    { key: 'published' as const, label: 'Published disclosures', value: projects.filter(p => p.disclosure_status === 'Published').length, detail: 'Published on the research hub', icon: Check },
    { key: 'review' as const, label: 'Under review', value: projects.filter(isUnderReview).length, detail: 'Awaiting review decisions', icon: Clock },
    { key: 'attention' as const, label: 'Action required', value: projects.filter(requiresAttention).length, detail: 'Documents or edits requested', icon: AlertCircle },
    { key: 'pending' as const, label: 'Pending requests', value: pendingCount, detail: 'Inquiries awaiting your response', icon: MessageSquare },
  ];
  return <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Disclosure summary">
    {metrics.map(({ key, label, value, detail, icon: Icon }) => <button key={key} type="button"
      onClick={() => key === 'pending' ? onPending() : onSelect(key)}
      aria-pressed={key === 'pending' ? undefined : selected === key}
      className={`group min-w-0 rounded-2xl border bg-white p-3 text-left transition-colors hover:border-ug-teal sm:p-5 ${selected === key ? 'border-ug-teal ring-1 ring-ug-teal' : 'border-slate-200'}`}>
      <span className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium leading-relaxed text-slate-600 sm:text-sm">{label}</span>
        <span className={`hidden shrink-0 rounded-lg p-2 sm:inline-flex ${key === 'attention' ? 'bg-amber-50 text-amber-700' : 'bg-teal-50 text-ug-teal'}`}><Icon size={18} aria-hidden="true" /></span>
      </span>
      <span className={`mt-3 block text-3xl font-bold tracking-tight ${key === 'attention' ? 'text-amber-700 dark:text-amber-300' : 'text-ug-navy'}`}>{value}</span>
      <span className="mt-2 hidden text-xs leading-relaxed text-slate-500 sm:block">{detail}</span>
    </button>)}
  </div>;
}

export function AttentionPanel({ projects, pendingCount, onViewAll, onPending }: {
  projects: Project[]; pendingCount: number; onViewAll: () => void; onPending: () => void;
}) {
  const tasks = projects.filter(requiresAttention);
  return <OverviewPanel title="Needs your attention" subtitle={tasks.length ? `${tasks.length} disclosure${tasks.length === 1 ? '' : 's'} need your input to move forward.` : 'Your next steps, all in one place.'}
    action={tasks.length > 2 ? <button type="button" onClick={onViewAll} className="min-h-11 text-sm font-semibold text-ug-teal">View all ({tasks.length}) →</button> : undefined}>
    {tasks.length ? <ul className="divide-y divide-slate-100">{tasks.slice(0, 2).map(project => <li key={project.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <span className="hidden rounded-xl bg-amber-50 p-3 text-amber-700 sm:inline-flex"><FileText size={20} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1"><h3 className="text-sm font-semibold text-ug-navy">{project.disclosure_status === 'Documents Requested' ? 'Provide the requested supporting documents' : 'Review the requested disclosure edits'}</h3><p className="mt-1 break-words text-sm text-slate-500">{project.title}</p></div>
      <Link to={disclosureWorkspacePath({ projectId: project.id, section: project.disclosure_status === 'Documents Requested' ? 'requests' : undefined })} className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-ug-navy px-4 py-2 text-sm font-semibold text-white hover:bg-ug-teal">{project.disclosure_status === 'Documents Requested' ? 'Open file requests' : 'Review edits'}</Link>
    </li>)}</ul> : <div className="flex items-start gap-3 rounded-xl bg-teal-50 p-4"><Check size={20} className="shrink-0 text-ug-teal" aria-hidden="true" /><p className="text-sm leading-relaxed text-slate-600">No disclosure edits or document requests need your attention.</p></div>}
    {pendingCount > 0 && <button type="button" onClick={onPending} className="mt-4 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-medium text-ug-navy hover:bg-slate-50"><span>View {pendingCount} pending request{pendingCount === 1 ? '' : 's'} in Messages</span><ArrowRight size={18} className="shrink-0" aria-hidden="true" /></button>}
  </OverviewPanel>;
}

export function RecentActivityPanel({ projects }: { projects: Project[] }) {
  const events = projects.flatMap(project => (project.disclosure_timeline || []).map((event, index) => ({ ...event, project, key: `${project.id}-${index}` })))
    .filter(event => timestamp(event.timestamp))
    .sort((a, b) => timestamp(b.timestamp) - timestamp(a.timestamp)).slice(0, 4);
  return <OverviewPanel title="Recent activity" subtitle="Latest updates from your disclosure history."
    action={<Link to="/dashboard/messages" className="inline-flex min-h-11 items-center text-sm font-semibold text-ug-teal">Open messages →</Link>}>
    {events.length ? <ol className="space-y-4">{events.map(event => <li key={event.key} className="flex items-start gap-3">
      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-ug-teal" />
      <div className="min-w-0 flex-1"><p className="break-words text-sm font-medium text-ug-navy">{event.event}</p><Link to={`/projects/${event.project.id}`} className="mt-1 block break-words text-sm text-slate-500 hover:text-ug-teal">{event.project.title}</Link></div>
      <time dateTime={event.timestamp} className="shrink-0 text-xs text-slate-500">{overviewDate(event.timestamp)}</time>
    </li>)}</ol> : <p className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-500">Review and publication updates will appear here as your disclosures progress.</p>}
  </OverviewPanel>;
}

export function OverviewDiscoveryPanel() {
  return <>
    <OverviewPanel title="Relevant opportunities" subtitle="Find the next step for your research." className="bg-teal-50">
      <p className="text-sm leading-relaxed text-slate-600">Explore industry challenges and collaboration matches in your research field.</p>
      <Link to="/dashboard/matches" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ug-teal">Explore your matches <ArrowRight size={16} aria-hidden="true" /></Link>
    </OverviewPanel>
    <OverviewPanel title="From the hub" subtitle="Discovery, industry news, and innovation.">
      <p className="text-sm leading-relaxed text-slate-600">Keep up with research releases, funding announcements, and partnership news.</p>
      <Link to="/news" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ug-teal">Browse hub news <ArrowRight size={16} aria-hidden="true" /></Link>
    </OverviewPanel>
  </>;
}

export function OverviewSkeleton() {
  return <div role="status" aria-label="Loading researcher overview" className="space-y-5">
    <span className="sr-only">Loading your research overview…</span>
    <div aria-hidden="true" className="space-y-5 motion-safe:animate-pulse"><div className="h-24 rounded-2xl bg-slate-200" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="h-28 rounded-2xl bg-slate-200" />)}</div>
      <div className="grid gap-5 xl:grid-cols-3"><div className="h-64 rounded-2xl bg-slate-200 xl:col-span-2" /><div className="h-64 rounded-2xl bg-slate-200" /></div>
    </div>
  </div>;
}
