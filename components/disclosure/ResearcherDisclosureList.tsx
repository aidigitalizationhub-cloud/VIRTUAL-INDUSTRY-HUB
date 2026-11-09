import { useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, FileText, Search, X } from 'lucide-react';
import type { IpDisclosureWorkspaceCase } from '../../types/ip';
import { IP_STATUS_LABELS } from '../../lib/ipSchemas';
import { disclosureDate, disclosureNextStep, disclosureStatusTone, disclosureTime, disclosureTitle, matchesDisclosureFilter, openDocumentRequests, type DisclosureFilter } from '../../lib/disclosurePresentation';
import { DisclosureCaseDetail } from './DisclosureCaseDetail';

const pageSize = 6;
const filters: Array<{ value: DisclosureFilter; label: string }> = [
  { value: 'all', label: 'All disclosures' }, { value: 'action', label: 'Needs attention' },
  { value: 'draft', label: 'Drafts' }, { value: 'review', label: 'In review' }, { value: 'outcome', label: 'Decisions' },
];

export function ResearcherDisclosureList({ items, warning, onRetry, onUpdated, onCreateProject }: {
  items: IpDisclosureWorkspaceCase[]; warning?: string | null; onRetry: () => void; onUpdated: () => void; onCreateProject?: () => void;
}) {
  const id = useId();
  const [params, setParams] = useSearchParams();
  const appliedTarget = useRef('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DisclosureFilter>('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const search = query.trim().toLocaleLowerCase();
  const matching = items.filter(item => matchesDisclosureFilter(item, filter) &&
    [disclosureTitle(item), item.disclosure.id, item.project?.department, item.project?.research_area, IP_STATUS_LABELS[item.disclosure.status]].filter(Boolean).join(' ').toLocaleLowerCase().includes(search))
    .sort((a, b) => (disclosureTime(b.disclosure.updated_at) - disclosureTime(a.disclosure.updated_at)) * (sort === 'newest' ? 1 : -1));
  const pageCount = Math.max(1, Math.ceil(matching.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const shown = matching.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const requestedDisclosure = params.get('disclosure') || '';
  const requestedProject = params.get('project') || '';
  const requestedSection = params.get('section') || '';
  const hasTarget = Boolean(requestedDisclosure || requestedProject);
  const targetKey = [requestedDisclosure, requestedProject, requestedSection].join('|');
  const target = hasTarget ? items.find(item => requestedDisclosure ? item.disclosure.id === requestedDisclosure : item.disclosure.project_id === requestedProject) : undefined;

  useEffect(() => {
    if (!hasTarget) { appliedTarget.current = ''; return; }
    if (!target || appliedTarget.current === targetKey) return;
    appliedTarget.current = targetKey;
    const ordered = [...items].sort((a, b) => disclosureTime(b.disclosure.updated_at) - disclosureTime(a.disclosure.updated_at));
    setQuery(''); setFilter('all'); setSort('newest');
    setPage(Math.floor(ordered.findIndex(item => item.disclosure.id === target.disclosure.id) / pageSize) + 1);
    setExpandedId(target.disclosure.id);
    const frame = requestAnimationFrame(() => {
      const trigger = document.getElementById(`${id}-${target.disclosure.id}-trigger`);
      const destination = requestedSection === 'requests' ? document.getElementById(`document-requests-${target.disclosure.id}`) || trigger : trigger;
      destination?.scrollIntoView({ block: 'start' });
      destination?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [hasTarget, targetKey, target, items, id, requestedSection]);

  const selectCase = (nextId: string | null) => {
    setExpandedId(nextId);
    const next = new URLSearchParams(params);
    next.delete('project'); next.delete('section'); next.delete('disclosure');
    if (nextId) { next.set('disclosure', nextId); appliedTarget.current = `${nextId}||`; }
    else appliedTarget.current = '';
    setParams(next, { replace: true });
  };

  const changePage = (next: number) => {
    setPage(next); setExpandedId(null);
    requestAnimationFrame(() => { const list = document.getElementById(`${id}-results`); list?.scrollIntoView({ block: 'start' }); list?.focus({ preventScroll: true }); });
  };

  return <section aria-label="Your disclosure records" className="disclosure-page min-w-0 space-y-4 [overflow-wrap:anywhere] [&_input]:text-base [&_select]:text-base sm:[&_input]:text-sm sm:[&_select]:text-sm dark:[&_.text-ug-teal]:text-teal-300 dark:[&_.text-amber-900]:text-amber-200 dark:[&_.text-amber-800]:text-amber-300">
    {warning && <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><p>{warning}</p><button type="button" onClick={onRetry} className="mt-2 min-h-11 font-semibold underline">Retry disclosure records</button></div>}
    {hasTarget && !target && <div role="status" className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600"><p>The selected disclosure is not available in your records.</p><button type="button" onClick={() => selectCase(null)} className="mt-2 min-h-11 font-semibold text-ug-teal">Show disclosure list</button></div>}
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1"><label htmlFor={`${id}-search`} className="sr-only">Search disclosures</label><Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 text-slate-500" /><input id={`${id}-search`} value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder="Search title, department, or reference…" type="search" className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-11 text-sm text-ug-navy focus:border-ug-teal" />{query && <button type="button" aria-label="Clear disclosure search" onClick={() => { setQuery(''); setPage(1); document.getElementById(`${id}-search`)?.focus(); }} className="absolute right-0 top-0 flex min-h-11 min-w-11 items-center justify-center text-slate-500"><X size={17} aria-hidden="true" /></button>}</div>
        <div className="sm:w-44"><label htmlFor={`${id}-sort`} className="sr-only">Sort disclosures</label><select id={`${id}-sort`} value={sort} onChange={event => { setSort(event.target.value); setPage(1); }} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600"><option value="newest">Latest update first</option><option value="oldest">Oldest update first</option></select></div>
      </div>
      <div role="group" aria-label="Filter disclosures" className="mt-3 flex flex-wrap gap-2">{filters.map(option => <button key={option.value} type="button" aria-pressed={filter === option.value} onClick={() => { setFilter(option.value); setPage(1); }} className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${filter === option.value ? 'border-ug-navy bg-ug-navy text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}><span>{option.label}</span><span className="text-xs opacity-80">{items.filter(item => matchesDisclosureFilter(item, option.value)).length}</span></button>)}</div>
    </div>
    <div id={`${id}-results`} tabIndex={-1} className="scroll-mt-4 space-y-3">
      <p role="status" aria-live="polite" className="text-xs text-slate-500">{matching.length ? `Showing ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, matching.length)} of ${matching.length} disclosures` : 'No matching disclosures'}</p>
      {shown.map(item => {
        const { disclosure, files, findings } = item;
        const title = disclosureTitle(item);
        const expanded = expandedId === disclosure.id;
        const panelId = `${id}-${disclosure.id}`;
        return <article key={disclosure.id} className={`min-w-0 overflow-hidden rounded-2xl border bg-white ${expanded ? 'border-ug-teal' : 'border-slate-200'}`}>
          <h3><button id={`${panelId}-trigger`} type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => selectCase(expanded ? null : disclosure.id)} className="flex min-h-11 w-full items-start gap-3 p-4 text-left hover:bg-slate-50 sm:p-5">
            <span className="hidden shrink-0 rounded-xl bg-slate-50 p-3 text-slate-500 sm:inline-flex"><FileText size={20} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${disclosureStatusTone(disclosure.status)}`}>{IP_STATUS_LABELS[disclosure.status] || disclosure.status}</span>{openDocumentRequests(item).length > 0 && <span className="text-xs font-medium text-amber-800 dark:text-amber-300">Documents requested</span>}</span><span className="mt-2 block break-words text-base font-semibold text-ug-navy">{title}</span><span className="mt-1 block text-xs font-normal leading-relaxed text-slate-500">Updated {disclosureDate(disclosure.updated_at)} · {files.length} files · {findings.length} findings</span><span className="mt-2 block text-sm font-normal text-slate-600">{disclosureNextStep(item).title}</span></span>
            <span className="mt-1 shrink-0 text-slate-500">{expanded ? <ChevronDown size={20} aria-hidden="true" /> : <ChevronRight size={20} aria-hidden="true" />}</span>
          </button></h3>
          {expanded && <div id={panelId} role="region" aria-label={`Disclosure details: ${title}`}><DisclosureCaseDetail item={item} onUpdated={onUpdated} /></div>}
        </article>;
      })}
      {!shown.length && <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center"><FileText size={28} className="mx-auto text-slate-500" aria-hidden="true" /><h3 className="mt-3 text-base font-semibold text-ug-navy">{items.length ? 'No disclosures match your filters' : 'Start your first disclosure'}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">{items.length ? 'Try a different title or status to find your disclosure.' : 'Create a project disclosure to track your IP questions, supporting evidence, and review feedback here.'}</p>{items.length ? <button type="button" onClick={() => { setQuery(''); setFilter('all'); setPage(1); }} className="mt-3 min-h-11 px-4 text-sm font-semibold text-ug-teal">Clear search and filters</button> : onCreateProject && <button type="button" onClick={onCreateProject} className="mt-4 min-h-11 rounded-xl bg-ug-navy px-4 py-2 text-sm font-semibold text-white">Create project disclosure</button>}</div>}
    </div>
    {pageCount > 1 && <nav aria-label="Disclosure pages" className="flex items-center justify-between gap-3"><button type="button" onClick={() => changePage(currentPage - 1)} disabled={currentPage === 1} className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-ug-navy disabled:cursor-not-allowed disabled:opacity-50">Previous</button><span className="text-xs text-slate-500">Page {currentPage} of {pageCount}</span><button type="button" onClick={() => changePage(currentPage + 1)} disabled={currentPage === pageCount} className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-ug-navy disabled:cursor-not-allowed disabled:opacity-50">Next</button></nav>}
  </section>;
}
