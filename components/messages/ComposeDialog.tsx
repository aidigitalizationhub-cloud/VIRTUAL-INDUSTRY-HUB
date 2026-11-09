import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronUp, Loader2, Minus, X } from 'lucide-react';
import type { User } from '../../types';
import { StorageService } from '../../services/storageService';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { useUiText } from '../../hooks/useUiText';
import { MessageReplyComposer } from '../dashboard/MessageReplyComposer';
import { encodeMessage, type MailDraft } from './messageModel';

interface Props {
  user: User; draft: MailDraft; saved: boolean;
  onChange: (update: (current: MailDraft) => MailDraft) => void;
  onClose: () => void; onDiscard: () => void; onSent: () => void; onBusyChange: (busy: boolean) => void;
}

export const ComposeDialog = ({ user, draft, saved, onChange, onClose, onDiscard, onSent, onBusyChange }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [error, setError] = useState('');
  const [searchError, setSearchError] = useState('');
  const text = useUiText();
  const busy = sending || uploading;
  const patch = (values: Partial<MailDraft>) => onChange(current => ({ ...current, ...values, updatedAt: new Date().toISOString() }));
  const close = () => { if (!busy) onClose(); };
  useDialogFocus(!minimized, ref, close);
  useEffect(() => {
    if (minimized) return;
    const frame = requestAnimationFrame(() => { ref.current?.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus(); });
    return () => cancelAnimationFrame(frame);
  }, [minimized]);
  useEffect(() => { onBusyChange(busy); return () => onBusyChange(false); }, [busy, onBusyChange]);
  useEffect(() => {
    let active = true;
    setSearchError('');
    if (query.trim().length < 2 || draft.recipient) { setResults([]); setSearching(false); return; }
    setSearching(true);
    const timeout = window.setTimeout(() => {
      void StorageService.searchUsers(query).then(users => { if (active) setResults(users.filter(person => person.id !== user.id)); })
        .catch(() => { if (active) { setResults([]); setSearchError('Recipients could not be loaded. Try again.'); } })
        .finally(() => { if (active) setSearching(false); });
    }, 250);
    return () => { active = false; window.clearTimeout(timeout); };
  }, [query, draft.recipient, user.id]);
  const send = async () => {
    if (busy || !draft.recipient || (!draft.message.trim() && !draft.attachments.length)) return;
    setSending(true); setError('');
    try {
      await StorageService.submitEOI(draft.projectId || null, user.name,
        encodeMessage([draft.subject.trim() && `Subject: ${draft.subject.trim()}`, draft.message.trim()].filter(Boolean).join('\n\n'), draft.attachments),
        draft.recipient.id, 'expressions_of_interest', draft.disclosureId);
      onSent();
    } catch (error) { setError(error instanceof Error ? error.message : 'Message could not be sent. Your draft has been kept.'); }
    finally { setSending(false); }
  };

  if (minimized) return createPortal(<button type="button" onClick={() => setMinimized(false)} aria-label={text('Restore message draft')} className="fixed bottom-24 right-3 z-[300] flex min-h-12 w-64 max-w-[calc(100vw-1.5rem)] items-center justify-between gap-3 rounded-t-xl border border-slate-300 bg-white px-4 py-3 text-left text-sm font-semibold text-ug-navy shadow-xl lg:bottom-4"><span className="truncate">{draft.subject || text('New message')}</span><ChevronUp size={18} className="shrink-0" aria-hidden="true" /></button>, document.body);

  return createPortal(<div className="fixed inset-0 z-[300] flex items-stretch justify-end bg-slate-950/20 sm:items-end sm:p-4">
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} className="flex h-dvh w-full min-w-0 flex-col overflow-hidden border border-slate-200 bg-white shadow-2xl [overflow-wrap:anywhere] sm:h-[min(40rem,calc(100dvh-2rem))] sm:max-w-xl sm:rounded-t-xl">
      <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 bg-slate-100 pl-4 pr-2"><h2 id={`${id}-title`} className="text-sm font-semibold text-ug-navy">{text('New message')}</h2><div className="flex"><button type="button" disabled={busy} onClick={() => setMinimized(true)} aria-label={text('Minimize message')} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-200 disabled:opacity-50"><Minus size={18} aria-hidden="true" /></button><button type="button" disabled={busy} onClick={close} aria-label={text('Close and save draft')} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-200 disabled:opacity-50"><X size={18} aria-hidden="true" /></button></div></header>
      <div className="shrink-0 border-b border-slate-200 px-4 py-2">
        {draft.recipient ? <div className="flex min-h-11 items-center gap-3"><span className="text-sm text-slate-500">{text('To')}</span><span className="inline-flex min-w-0 items-center rounded-full border border-slate-200 bg-slate-50 pl-3 text-sm text-slate-700"><span className="truncate">{draft.recipient.name}</span><button type="button" aria-label={text('Change recipient')} disabled={busy} onClick={() => { patch({ recipient: null }); setQuery(''); }} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full"><X size={15} aria-hidden="true" /></button></span></div> : <>
          <label htmlFor={`${id}-to`} className="sr-only">{text('Find a recipient')}</label><div className="flex min-h-11 items-center gap-3"><span className="text-sm text-slate-500" aria-hidden="true">{text('To')}</span><input ref={inputRef} id={`${id}-to`} value={query} onChange={event => setQuery(event.target.value)} disabled={busy} placeholder={text('Find a recipient')} aria-describedby={`${id}-recipient-hint`} onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); resultsRef.current?.querySelector('button')?.focus(); } }} autoComplete="off" className="min-h-11 min-w-0 flex-1 bg-white text-base text-slate-700 sm:text-sm" /></div>
          <p id={`${id}-recipient-hint`} className="text-xs text-slate-500">{text('Enter at least two characters.')}</p>
          {searching && <p role="status" className="mt-2 flex items-center gap-2 text-xs text-slate-500"><Loader2 size={14} className="animate-spin" aria-hidden="true" />{text('Searching…')}</p>}
          {searchError && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">{text(searchError)}</p>}
          {!searching && !searchError && query.trim().length >= 2 && !results.length && <p role="status" className="mt-2 text-xs text-slate-500">{text('No recipients found')}</p>}
          <ul ref={resultsRef} aria-label={text('Recipient results')} className="max-h-36 overflow-y-auto">{results.map((person, index) => <li key={person.id}><button type="button" disabled={busy} onClick={() => { patch({ recipient: { id: person.id, name: person.name, role: person.role } }); setResults([]); }} onKeyDown={event => { const buttons = resultsRef.current?.querySelectorAll<HTMLButtonElement>('button'); if (event.key === 'ArrowDown') { event.preventDefault(); buttons?.[Math.min(index + 1, results.length - 1)]?.focus(); } if (event.key === 'ArrowUp') { event.preventDefault(); if (index === 0) inputRef.current?.focus(); else buttons?.[index - 1]?.focus(); } }} className="min-h-11 w-full rounded-lg p-3 text-left text-sm text-ug-navy hover:bg-slate-50">{person.name}{' '}<span className="ml-2 text-xs text-slate-500">{text(person.role)}</span></button></li>)}</ul>
        </>}
      </div>
      <div className="shrink-0 border-b border-slate-200 px-4"><label htmlFor={`${id}-subject`} className="sr-only">{text('Subject (optional)')}</label><input id={`${id}-subject`} value={draft.subject} onChange={event => patch({ subject: event.target.value })} maxLength={200} disabled={sending} placeholder={text('Subject')} className="min-h-12 w-full bg-white text-base text-slate-700 sm:text-sm" /></div>
      {error && <p role="alert" className="shrink-0 border-b border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{text(error)}</p>}
      <MessageReplyComposer label={text('Message')} variant="compose" value={draft.message} onChange={message => patch({ message })} attachments={draft.attachments} onRemove={index => onChange(current => ({ ...current, attachments: current.attachments.filter((_, i) => i !== index), updatedAt: new Date().toISOString() }))} onFile={async (event, type) => {
        const input = event.currentTarget; const file = input.files?.[0]; if (!file || busy) return;
        setUploading(true); setError('');
        try { const url = await StorageService.uploadFile(file, 'projects'); onChange(current => ({ ...current, attachments: [...current.attachments, { name: file.name, url, type }], updatedAt: new Date().toISOString() })); }
        catch (error) { setError(error instanceof Error ? error.message : 'Attachment upload failed. Try again.'); }
        finally { setUploading(false); input.value = ''; }
      }} onDiscard={() => { if (!busy) onDiscard(); }} onSend={() => void send()} sending={sending} uploading={uploading} disabled={!draft.recipient} draftStatus={text(saved ? 'Saved on this device' : 'Draft kept while this page is open')} placeholder={text('Write your message')} sendLabel={text('Send message')} />
    </div>
  </div>, document.body);
};
