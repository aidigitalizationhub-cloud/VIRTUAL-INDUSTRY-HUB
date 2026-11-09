import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Search, Send, Target, X } from 'lucide-react';
import { useDialogFocus } from '../../hooks/useDialogFocus';

export const matchScore = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100 ? Math.round(value) : null;

export function MatchScore({ value }: { value: unknown }) {
  const score = matchScore(value);
  return score === null ? null : <span aria-label={`${score}% match score`} className="shrink-0 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800">{score}% match</span>;
}

export function MatchSearch({ query, onQuery, label, children }: { query: string; onQuery: (query: string) => void; label: string; children?: ReactNode }) {
  const id = useId();
  return <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 [&_input]:text-base [&_select]:text-base sm:flex-row sm:items-center sm:p-4 sm:[&_input]:text-sm sm:[&_select]:text-sm">
    <div className="relative min-w-0 flex-1"><label htmlFor={id} className="sr-only">{label}</label><Search size={18} className="pointer-events-none absolute left-3 top-3.5 text-slate-500" aria-hidden="true" /><input id={id} type="search" value={query} onChange={event => onQuery(event.target.value)} placeholder={label} className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-11 text-sm text-ug-navy" />{query && <button type="button" onClick={() => onQuery('')} aria-label={`Clear ${label.toLowerCase()}`} className="absolute right-0 top-0 flex min-h-11 min-w-11 items-center justify-center text-slate-500"><X size={17} aria-hidden="true" /></button>}</div>
    {children}
  </div>;
}

export function MatchEmpty({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center sm:p-6"><Target size={24} className="mx-auto text-slate-500" aria-hidden="true" /><h3 className="mt-3 text-base font-semibold text-ug-navy">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">{description}</p>{action && <div className="mt-3">{action}</div>}</div>;
}

export function MatchLoading({ label = 'Loading your matches…' }: { label?: string }) {
  return <div role="status" className="space-y-3"><p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" aria-hidden="true" />{label}</p>{[0, 1, 2].map(index => <div key={index} aria-hidden="true" className="h-32 rounded-xl bg-slate-200 motion-safe:animate-pulse" />)}</div>;
}

export function ProposalDialog({ title, recipient, subject, message, onSubject, onMessage, onSubmit, onClose, pending, error, children }: {
  title: string; recipient: string; subject: string; message: string; onSubject: (value: string) => void; onMessage: (value: string) => void;
  onSubmit: () => void; onClose: () => void; pending: boolean; error?: string; children?: ReactNode;
}) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(true, ref, () => { if (!pending) onClose(); });
  return createPortal(<div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/60 p-3 sm:p-5">
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} tabIndex={-1} className="flex max-h-[calc(100dvh-1.5rem)] w-full min-w-0 max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm shadow-xl [overflow-wrap:anywhere]">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 p-4 sm:px-5"><div className="min-w-0"><h2 id={`${id}-title`} className="text-lg font-semibold text-ug-navy">{title}</h2><p id={`${id}-description`} className="mt-1 text-sm text-slate-500">To {recipient}. Review and edit before sending.</p></div><button type="button" onClick={onClose} disabled={pending} aria-label="Close proposal" className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-50 disabled:opacity-50"><X size={20} aria-hidden="true" /></button></header>
      <form onSubmit={event => { event.preventDefault(); if (!pending && subject.trim() && message.trim()) onSubmit(); }} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 space-y-4 overflow-y-auto p-4 sm:p-5">
          <fieldset disabled={pending} className="min-w-0 space-y-4">
            {children}
            <div><label htmlFor={`${id}-subject`} className="mb-1.5 block text-sm font-medium text-ug-navy">Subject</label><input id={`${id}-subject`} value={subject} onChange={event => onSubject(event.target.value)} required maxLength={250} className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-base text-ug-navy sm:text-sm" /></div>
            <div><label htmlFor={`${id}-message`} className="mb-1.5 block text-sm font-medium text-ug-navy">Message</label><textarea id={`${id}-message`} value={message} onChange={event => onMessage(event.target.value)} required maxLength={10000} rows={7} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-base leading-relaxed text-slate-700 sm:text-sm" /><p className="mt-1 text-xs text-slate-500">Your message will be available in Messages after sending.</p></div>
          </fieldset>
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        </div>
        <footer className="flex shrink-0 gap-2 border-t border-slate-200 bg-white p-3 sm:justify-end sm:px-5"><button type="button" disabled={pending} onClick={onClose} className="min-h-11 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 disabled:opacity-50 sm:flex-none">Cancel</button><button type="submit" disabled={pending || !subject.trim() || !message.trim()} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-ug-navy px-4 py-2 text-sm font-semibold text-white hover:bg-ug-teal disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none">{pending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}{pending ? 'Sending…' : 'Send proposal'}</button></footer>
      </form>
    </div>
  </div>, document.body);
}
