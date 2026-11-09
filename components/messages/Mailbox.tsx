import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, FileText, Inbox, Loader2, Mail, MailCheck, Pencil, RefreshCw, Search, Send, Star, X } from 'lucide-react';
import type { User } from '../../types';
import { StorageService } from '../../services/storageService';
import { useUiText } from '../../hooks/useUiText';
import { useToast } from '../../contexts/ToastContext';
import { UnsavedChangesGuard } from '../ui/UnsavedChangesGuard';
import { MessageReplyComposer } from '../dashboard/MessageReplyComposer';
import { ComposeDialog } from './ComposeDialog';
import { MessageThread } from './MessageThread';
import { ThreadList } from './ThreadList';
import { useMailboxState } from './useMailboxState';
import { encodeMessage, findTargetThread, hasDraftContent, hasUnread, mailDate, mailRowId, messageContent, messageTime, normalizeThreads, participantName, partnerId, replyDisclosureId, threadKey, threadSubject, type MailDraft, type MailFolder, type Message, type ReplyDraft, type Thread } from './messageModel';

const pageSize = 20;
const folders = [{ id: 'inbox', label: 'Inbox', icon: Inbox }, { id: 'starred', label: 'Starred', icon: Star }, { id: 'sent', label: 'Sent', icon: Send }, { id: 'drafts', label: 'Drafts', icon: FileText }] as const;
const replyInputId = 'mail-reply-message';

export function Mailbox({ user, initialThreadId, onResetInitialThread, onUnreadChange }: { user: User; initialThreadId?: string | null; onResetInitialThread?: () => void; onUnreadChange?: (count: number) => void }) {
  const text = useUiText();
  const [targetParams, setTargetParams] = useSearchParams();
  const queryTargetId = targetParams.get('thread');
  const targetProjectId = targetParams.get('project');
  const targetRecipientId = targetParams.get('recipient');
  const targetDisclosureId = targetParams.get('disclosure');
  const hasQueryTarget = Boolean(queryTargetId || targetProjectId || targetRecipientId || targetDisclosureId);
  const targetId = hasQueryTarget ? queryTargetId : initialThreadId;
  const targetSignature = JSON.stringify([targetId || '', targetProjectId || '', targetRecipientId || '', targetDisclosureId || '']);
  const { showToast } = useToast();
  const { state: local, setState: setLocal, saved } = useMailboxState(user.id);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selected, setSelected] = useState('');
  const [folder, setFolder] = useState<MailFolder>('inbox');
  const [query, setQuery] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [mailError, setMailError] = useState('');
  const [replyErrors, setReplyErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [marking, setMarking] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [composeId, setComposeId] = useState<string | null>(null);
  const [composeBusy, setComposeBusy] = useState(false);
  const sequence = useRef(0);
  const mounted = useRef(true);
  const inFlight = useRef(false);
  const readIds = useRef(new Set<string>());
  const pendingRead = useRef(new Set<string>());
  const handledInitial = useRef<string | null>(null);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const readingRef = useRef<HTMLDivElement>(null);

  const reload = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    const request = ++sequence.current;
    setRefreshing(true);
    try {
      const next = normalizeThreads(await StorageService.getConversations(user.id) as Thread[])
        .map(thread => thread.map(message => readIds.current.has(message.id) ? { ...message, read: true } : message));
      if (mounted.current && request === sequence.current) { setThreads(next); setMailError(''); }
    } catch (error) {
      if (mounted.current && request === sequence.current) setMailError(error instanceof Error ? error.message : 'Messages could not be loaded. Try again.');
      throw error;
    } finally {
      if (request === sequence.current) { inFlight.current = false; if (mounted.current) { setRefreshing(false); setLoading(false); } }
    }
  }, [user.id]);

  useEffect(() => {
    mounted.current = true;
    void reload().catch(() => {});
    const interval = window.setInterval(() => { if (!document.hidden) void reload().catch(() => {}); }, 7000);
    return () => { mounted.current = false; sequence.current += 1; inFlight.current = false; window.clearInterval(interval); };
  }, [reload]);

  const markRead = useCallback(async (thread: Thread) => {
    const key = threadKey(thread, user.id);
    if (!hasUnread(thread, user.id) || pendingRead.current.has(key)) return;
    pendingRead.current.add(key);
    try {
      await StorageService.markAsRead(user.id, thread[0].project_id, partnerId(thread[0], user.id));
      for (const message of thread) if (message.recipient_id === user.id) readIds.current.add(message.id);
      if (mounted.current) setThreads(current => current.map(item => item.map(message => readIds.current.has(message.id) ? { ...message, read: true } : message)));
    } finally { pendingRead.current.delete(key); }
  }, [user.id]);

  const clearTarget = useCallback(() => {
    if (hasQueryTarget) {
      const next = new URLSearchParams(targetParams);
      for (const key of ['thread', 'project', 'recipient', 'disclosure']) next.delete(key);
      setTargetParams(next, { replace: true });
    }
    if (initialThreadId) onResetInitialThread?.();
  }, [hasQueryTarget, targetParams, setTargetParams, initialThreadId, onResetInitialThread]);

  const openThread = useCallback((thread: Thread, resetTarget = true) => {
    if (resetTarget) clearTarget();
    setSelected(threadKey(thread, user.id)); setChecked([]);
    requestAnimationFrame(() => { readingRef.current?.scrollTo({ top: 0 }); document.getElementById('mail-reading-title')?.focus({ preventScroll: true }); });
    void markRead(thread).catch(() => setMailError('Read status could not be updated. Use Mark as read to try again.'));
  }, [markRead, user.id, clearTarget]);

  const startCompose = useCallback((recipient: User | null = null, context?: { projectId?: string | null; disclosureId?: string | null }) => {
    const draft: MailDraft = { id: crypto.randomUUID(), recipient: recipient ? { id: recipient.id, name: recipient.name, role: recipient.role } : null, subject: '', message: '', attachments: [], updatedAt: new Date().toISOString(), projectId: context?.projectId, disclosureId: context?.disclosureId };
    setLocal(current => ({ ...current, composeDrafts: [...current.composeDrafts, draft], contacts: recipient ? { ...current.contacts, [recipient.id]: recipient.name } : current.contacts }));
    setComposeId(draft.id);
  }, [setLocal]);

  useEffect(() => {
    if (!hasQueryTarget && (!targetId || targetId === 'all')) { handledInitial.current = null; return; }
    if (loading || (mailError && !threads.length) || handledInitial.current === targetSignature) return;
    handledInitial.current = targetSignature;
    const target = findTargetThread(threads, user.id, { targetId, projectId: targetProjectId, recipientId: targetRecipientId, disclosureId: targetDisclosureId });
    if (target) { openThread(target, false); onResetInitialThread?.(); }
    else if (targetRecipientId || targetId) void StorageService.getProfile(targetRecipientId || targetId!).then(profile => {
      if (!mounted.current || handledInitial.current !== targetSignature) return;
      if (profile) { startCompose(profile, { projectId: targetProjectId, disclosureId: targetDisclosureId }); clearTarget(); }
      else setMailError('The recipient could not be loaded. Choose a recipient with Compose.');
    }).catch(() => { if (mounted.current) setMailError('The recipient could not be loaded. Choose a recipient with Compose.'); })
      .finally(() => { if (mounted.current) onResetInitialThread?.(); });
    else setMailError('The requested conversation is not available. Use Compose to start a conversation.');
  }, [hasQueryTarget, targetId, targetProjectId, targetRecipientId, targetDisclosureId, targetSignature, loading, mailError, threads, openThread, onResetInitialThread, startCompose, user.id]);

  const current = threads.find(thread => threadKey(thread, user.id) === selected);
  const starred = new Set(local.starred);
  const currentDraft = local.replies[selected];
  const replyError = replyErrors[selected];
  const activeCompose = local.composeDrafts.find(draft => draft.id === composeId);
  const composeDrafts = local.composeDrafts.filter(hasDraftContent);
  const replyDrafts = Object.entries(local.replies);
  const draftCount = composeDrafts.length + replyDrafts.length;
  const unreadCount = threads.filter(thread => hasUnread(thread, user.id)).length;
  useEffect(() => {
    if (!loading && (threads.length || !mailError)) onUnreadChange?.(threads.reduce((total, thread) => total + thread.filter(message => !message.read && message.recipient_id === user.id).length, 0));
  }, [threads, loading, mailError, onUnreadChange, user.id]);
  const needle = query.trim().toLocaleLowerCase();
  const visibleThreads = threads.filter(thread => {
    if (!needle && (folder === 'inbox' ? !thread.some(message => message.recipient_id === user.id) : folder === 'sent' ? !thread.some(message => message.sender_id === user.id) : folder === 'starred' ? !starred.has(threadKey(thread, user.id)) : false)) return false;
    if (unreadOnly && !hasUnread(thread, user.id)) return false;
    return !needle || [participantName(thread, user.id, local.contacts), threadSubject(thread), ...thread.map(message => messageContent(message.message).body), local.replies[threadKey(thread, user.id)]?.message].filter(Boolean).join(' ').toLocaleLowerCase().includes(needle);
  }).sort((a, b) => messageTime(local.replies[threadKey(b, user.id)]?.updatedAt || b[0].created_at) - messageTime(local.replies[threadKey(a, user.id)]?.updatedAt || a[0].created_at));
  const draftRows = [
    ...composeDrafts.map(draft => ({ id: draft.id, subject: draft.subject || text('No subject'), message: draft.message, name: draft.recipient?.name || text('No recipient'), date: draft.updatedAt, thread: undefined as Thread | undefined, compose: draft.id })),
    ...replyDrafts.map(([key, draft]) => { const thread = threads.find(item => threadKey(item, user.id) === key); return { id: key, subject: draft.subject, message: draft.message, name: thread ? participantName(thread, user.id, local.contacts) : text('Conversation unavailable'), date: draft.updatedAt, thread, compose: undefined }; }),
  ].filter(draft => !needle || [draft.subject, draft.message, draft.name].join(' ').toLocaleLowerCase().includes(needle)).sort((a, b) => messageTime(b.date) - messageTime(a.date));
  const count = folder === 'drafts' ? draftRows.length : visibleThreads.length;
  const pageCount = Math.max(1, Math.ceil(count / pageSize));
  const currentPage = Math.min(page, pageCount);
  const offset = (currentPage - 1) * pageSize;
  const pageThreads = visibleThreads.slice(offset, offset + pageSize);
  const checkedSet = new Set(checked);
  const pageKeys = pageThreads.map(thread => threadKey(thread, user.id));
  const allChecked = pageKeys.length > 0 && pageKeys.every(key => checkedSet.has(key));
  const someChecked = pageKeys.some(key => checkedSet.has(key));
  useEffect(() => { if (selectAllRef.current) selectAllRef.current.indeterminate = someChecked && !allChecked; }, [someChecked, allChecked, current]);

  const updateReply = (key: string, subject: string, update: (draft: ReplyDraft) => ReplyDraft) => {
    setLocal(state => {
      const next = update(state.replies[key] || { message: '', attachments: [], subject, updatedAt: '' });
      const replies = { ...state.replies };
      if (!next.message.trim() && !next.attachments.length) delete replies[key];
      else replies[key] = { ...next, updatedAt: new Date().toISOString() };
      return { ...state, replies };
    });
  };
  const discardReply = (key: string) => {
    setLocal(state => { const replies = { ...state.replies }; delete replies[key]; return { ...state, replies }; });
    setReplyErrors(errors => { const next = { ...errors }; delete next[key]; return next; });
  };
  const toggleStar = (key: string) => setLocal(state => ({ ...state, starred: state.starred.includes(key) ? state.starred.filter(item => item !== key) : [...state.starred, key] }));
  const toggleCheck = (key: string) => setChecked(state => state.includes(key) ? state.filter(item => item !== key) : [...state, key]);
  const changeFolder = (next: MailFolder) => { clearTarget(); setFolder(next); setSelected(''); setQuery(''); setUnreadOnly(false); setPage(1); setChecked([]); };
  const back = () => { const key = selected; clearTarget(); setSelected(''); requestAnimationFrame(() => (document.getElementById(mailRowId(key)) || document.getElementById('mail-search'))?.focus()); };
  const focusReply = () => { const input = document.getElementById(replyInputId); input?.scrollIntoView({ block: 'center' }); input?.focus({ preventScroll: true }); };
  const sendReply = async () => {
    if (!current || !currentDraft || sending || uploading || (!currentDraft.message.trim() && !currentDraft.attachments.length)) return;
    const key = selected;
    setSending(true); setReplyErrors(errors => ({ ...errors, [key]: '' }));
    try {
      await StorageService.submitEOI(current[0].project_id, user.name, encodeMessage(currentDraft.message.trim(), currentDraft.attachments), partnerId(current[0], user.id), 'expressions_of_interest', replyDisclosureId(current, targetDisclosureId));
      discardReply(key); showToast(text('Message sent'), 'success');
      await reload().catch(() => setMailError('Message sent. Refresh the mailbox to see the latest conversation.'));
    } catch (error) { setReplyErrors(errors => ({ ...errors, [key]: error instanceof Error ? error.message : 'Message could not be sent. Your draft has been kept.' })); }
    finally { setSending(false); }
  };
  const decide = async (message: Message, allow: boolean) => {
    if (actingId) return;
    setActingId(message.id);
    try {
      await StorageService.updateEOIStatus(message.id, allow ? `released:${Date.now()}` : 'declined');
      await StorageService.submitEOI(message.project_id, user.name, allow ? 'Access granted. You can open the technical brief for one hour.' : 'Access declined. Your technical brief request was declined.', message.sender_id, 'expressions_of_interest', message.disclosure_id);
      await reload(); showToast(text(allow ? 'Access granted' : 'Access declined'), 'success');
    } catch (error) { setMailError(error instanceof Error ? error.message : 'The access decision could not be completed. Try again.'); }
    finally { setActingId(null); }
  };
  const markSelectedRead = async () => {
    if (marking) return;
    setMarking(true); setMailError('');
    const targets = current ? [current] : threads.filter(thread => checkedSet.has(threadKey(thread, user.id)));
    let failed = 0;
    for (let i = 0; i < targets.length; i += 4) {
      const results = await Promise.allSettled(targets.slice(i, i + 4).map(markRead));
      failed += results.filter(result => result.status === 'rejected').length;
    }
    if (failed) setMailError('Some conversations could not be marked as read. Try again.');
    else setChecked([]);
    setMarking(false);
  };
  const removeCompose = (id: string) => setLocal(state => ({ ...state, composeDrafts: state.composeDrafts.filter(draft => draft.id !== id) }));
  const closeCompose = () => { setLocal(state => ({ ...state, composeDrafts: state.composeDrafts.filter(draft => draft.id !== composeId || hasDraftContent(draft)) })); setComposeId(null); };
  const selectedIndex = current ? visibleThreads.findIndex(thread => threadKey(thread, user.id) === selected) : -1;
  const heading = needle ? text('Search results') : text(folders.find(item => item.id === folder)!.label);
  const hasLocalDrafts = draftCount > 0;
  const iconButton = 'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40';

  return <section aria-label={text('Mailbox')} className="min-w-0 space-y-3 [overflow-wrap:anywhere]">
    <UnsavedChangesGuard dirty={!saved && hasLocalDrafts && !sending && !composeBusy} />
    <header className="flex items-center justify-between gap-3"><h1 className="text-2xl font-semibold tracking-tight text-ug-navy">{text('Messages')}</h1><button type="button" onClick={() => startCompose()} disabled={composeBusy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-900 hover:bg-blue-200 disabled:opacity-50"><Pencil size={18} aria-hidden="true" />{text('Compose')}</button></header>
    <div className="flex h-[calc(100dvh-15rem)] min-h-96 min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white sm:h-[calc(100dvh-14rem)] xl:flex-row">
      <nav aria-label={text('Mail folders')} className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 p-2 xl:w-40 xl:flex-col xl:items-stretch xl:overflow-y-auto xl:border-b-0 xl:border-r xl:py-4">
        {folders.map(({ id, label, icon: Icon }) => {
          const badge = id === 'inbox' ? unreadCount : id === 'drafts' ? draftCount : id === 'starred' ? threads.filter(thread => starred.has(threadKey(thread, user.id))).length : 0;
          return <button key={id} type="button" aria-current={folder === id && !needle ? 'page' : undefined} onClick={() => changeFolder(id)} className={`inline-flex min-h-11 flex-none items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-xs font-medium sm:gap-2 sm:px-3 xl:justify-start xl:text-sm ${folder === id && !needle ? 'bg-blue-100 text-blue-900' : 'text-slate-600 hover:bg-slate-100'}`}><Icon size={17} aria-hidden="true" className="hidden shrink-0 sm:block" /><span>{text(label)}</span>{badge > 0 && <span className="ml-1 whitespace-nowrap text-xs font-semibold xl:ml-auto">{badge > 99 ? '99+' : badge}</span>}</button>;
        })}
      </nav>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="shrink-0 border-b border-slate-200 px-3 py-2 sm:px-4"><div className="relative"><label htmlFor="mail-search" className="sr-only">{text('Search messages')}</label><Search size={20} className="pointer-events-none absolute left-3 top-3 text-slate-500" aria-hidden="true" /><input id="mail-search" type="search" value={query} onChange={event => { clearTarget(); setQuery(event.target.value); setSelected(''); setPage(1); setChecked([]); }} placeholder={text(folder === 'drafts' ? 'Search drafts' : 'Search mail')} className="min-h-11 w-full rounded-full border border-slate-200 bg-slate-100 py-2.5 pl-11 pr-11 text-base text-slate-700 sm:text-sm" />{query && <button type="button" aria-label={text('Clear message search')} onClick={() => { setQuery(''); setPage(1); }} className={`absolute right-0 top-0 ${iconButton}`}><X size={18} aria-hidden="true" /></button>}</div></div>
        {mailError && <div role="alert" className="flex shrink-0 items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:text-amber-200"><p className="min-w-0 flex-1">{text(mailError)}</p><button type="button" onClick={() => void reload().catch(() => {})} disabled={refreshing} className="min-h-11 shrink-0 px-2 font-semibold underline">{text('Retry')}</button></div>}
        <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-slate-200 px-2 py-1.5 sm:px-3">
          {current ? <>
            <button type="button" onClick={back} aria-label={text(folder === 'inbox' ? 'Back to inbox' : 'Back to message list')} className={iconButton}><ArrowLeft size={20} aria-hidden="true" /></button>
            <button type="button" onClick={() => toggleStar(selected)} aria-pressed={starred.has(selected)} aria-label={text(starred.has(selected) ? 'Unstar conversation' : 'Star conversation')} className={iconButton}><Star size={19} className={starred.has(selected) ? 'fill-amber-400 text-amber-600' : ''} aria-hidden="true" /></button>
            {hasUnread(current, user.id) && <button type="button" onClick={() => void markSelectedRead()} disabled={marking} aria-label={text('Mark as read')} className={iconButton}><MailCheck size={19} aria-hidden="true" /></button>}
          </> : <>
            {folder !== 'drafts' && <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center"><input ref={selectAllRef} type="checkbox" checked={allChecked} disabled={!pageThreads.length} onChange={() => setChecked(allChecked ? checked.filter(key => !pageKeys.includes(key)) : [...new Set([...checked, ...pageKeys])])} aria-label={text('Select all conversations on this page')} className="h-4 w-4 accent-blue-700" /></label>}
            <h2 className="sr-only sm:not-sr-only sm:ml-1 sm:text-sm sm:font-semibold sm:text-ug-navy">{checked.length ? `${checked.length} ${text('selected')}` : heading}</h2>
            {checked.length > 0 && <button type="button" onClick={() => void markSelectedRead()} disabled={marking} aria-label={text('Mark selected as read')} className={iconButton}>{marking ? <Loader2 size={19} className="animate-spin" aria-hidden="true" /> : <MailCheck size={19} aria-hidden="true" />}</button>}
          </>}
          <button type="button" onClick={() => void reload().catch(() => {})} disabled={refreshing} aria-label={text('Refresh mailbox')} className={iconButton}><RefreshCw size={17} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" /></button>
          {!current && folder !== 'drafts' && <button type="button" aria-label={text('Unread only')} aria-pressed={unreadOnly} onClick={() => { setUnreadOnly(value => !value); setPage(1); setChecked([]); }} className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-xs font-medium ${unreadOnly ? 'bg-blue-100 text-blue-900' : 'text-slate-600 hover:bg-slate-100'}`}><Mail size={17} aria-hidden="true" /><span className="hidden sm:inline">{text('Unread only')}</span></button>}
          <div className="ml-auto flex items-center"><span className="sr-only whitespace-nowrap text-xs text-slate-500 sm:not-sr-only sm:mr-1">{current ? selectedIndex >= 0 ? `${selectedIndex + 1} ${text('of')} ${visibleThreads.length}` : '' : count ? `${offset + 1}–${Math.min(offset + pageSize, count)} ${text('of')} ${count}` : '0'}</span><button type="button" aria-label={text(current ? 'Previous conversation' : 'Previous page')} disabled={current ? selectedIndex <= 0 : currentPage <= 1} onClick={() => { if (current) openThread(visibleThreads[selectedIndex - 1]); else { setPage(currentPage - 1); setChecked([]); } }} className={iconButton}><ChevronLeft size={18} aria-hidden="true" /></button><button type="button" aria-label={text(current ? 'Next conversation' : 'Next page')} disabled={current ? selectedIndex < 0 || selectedIndex >= visibleThreads.length - 1 : currentPage >= pageCount} onClick={() => { if (current) openThread(visibleThreads[selectedIndex + 1]); else { setPage(currentPage + 1); setChecked([]); } }} className={iconButton}><ChevronRight size={18} aria-hidden="true" /></button></div>
        </div>
        <div ref={readingRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {current ? <>
            <div className="px-4 pb-2 pt-5 sm:px-6"><h2 id="mail-reading-title" tabIndex={-1} className="break-words text-xl font-normal leading-relaxed text-ug-navy sm:text-2xl">{threadSubject(current)}</h2>{current[0].projects?.title && current[0].projects.title !== threadSubject(current) && <p className="mt-1 text-xs text-slate-500">{current[0].projects.title}</p>}</div>
            <MessageThread key={selected} thread={current} userId={user.id} actingId={actingId} onDecision={(message, allow) => void decide(message, allow)} onReply={focusReply} />
            <div className="px-3 pb-5 pt-2 sm:px-6"><h3 className="mb-2 text-sm font-medium text-slate-600">{text('Reply to')} {participantName(current, user.id, local.contacts)}</h3>{replyError && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{text(replyError)}</p>}
              <MessageReplyComposer inputId={replyInputId} value={currentDraft?.message || ''} onChange={message => { setReplyErrors(errors => ({ ...errors, [selected]: '' })); updateReply(selected, threadSubject(current), draft => ({ ...draft, message })); }} attachments={currentDraft?.attachments || []} onRemove={index => updateReply(selected, threadSubject(current), draft => ({ ...draft, attachments: draft.attachments.filter((_, i) => i !== index) }))} onFile={async (event, type) => {
                const input = event.currentTarget; const file = input.files?.[0]; if (!file || uploading || sending) return;
                const key = selected; const subject = threadSubject(current);
                setUploading(true); setReplyErrors(errors => ({ ...errors, [key]: '' }));
                try { const url = await StorageService.uploadFile(file, 'projects'); updateReply(key, subject, draft => ({ ...draft, attachments: [...draft.attachments, { name: file.name, url, type }] })); }
                catch (error) { setReplyErrors(errors => ({ ...errors, [key]: error instanceof Error ? error.message : 'Attachment upload failed. Try again.' })); }
                finally { setUploading(false); input.value = ''; }
              }} onDiscard={() => discardReply(selected)} onSend={() => void sendReply()} sending={sending} uploading={uploading} placeholder={text('Write your reply')} sendLabel={text('Send message')} draftStatus={currentDraft ? text(saved ? 'Draft saved on this device' : 'Draft kept while this page is open') : undefined} />
            </div>
          </> : loading ? <div role="status" aria-label={text('Loading messages')} className="space-y-2 p-4"><span className="sr-only">{text('Loading messages…')}</span>{[0, 1, 2, 3, 4].map(index => <div key={index} aria-hidden="true" className="h-12 rounded-lg bg-slate-100 motion-safe:animate-pulse" />)}</div>
            : mailError && !threads.length ? <p className="p-6 text-sm text-slate-500">{text('Use Retry or Refresh to load your mailbox.')}</p>
            : folder === 'drafts' ? draftRows.length ? <ul aria-label={text('Saved drafts')} className="divide-y divide-slate-200">{draftRows.slice(offset, offset + pageSize).map(draft => <li key={draft.id}><button type="button" disabled={!draft.compose && !draft.thread} onClick={() => draft.compose ? setComposeId(draft.compose) : draft.thread && openThread(draft.thread)} className="flex min-h-20 w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 disabled:opacity-60"><span className="mt-1 text-xs font-medium text-red-700 dark:text-red-300">{text('Draft')}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ug-navy">{draft.subject}</span><span className="mt-1 block truncate text-xs text-slate-600">{text('To')}: {draft.name}</span><span className="mt-1 block truncate text-sm text-slate-500">{draft.message || text('Attachment')}</span></span><time dateTime={draft.date || undefined} className="shrink-0 text-xs text-slate-500">{mailDate(draft.date)}</time></button></li>)}</ul> : <MailEmpty title={text('No saved drafts')} description={text('Messages you write are saved on this device until you send or discard them.')} />
            : pageThreads.length ? <ThreadList threads={pageThreads} userId={user.id} folder={folder} checked={checkedSet} starred={starred} drafts={local.replies} contacts={local.contacts} onSelect={openThread} onCheck={toggleCheck} onStar={toggleStar} />
            : <MailEmpty title={text(needle || unreadOnly ? 'No matching conversations' : folder === 'starred' ? 'No starred conversations' : folder === 'sent' ? 'No sent messages yet' : 'Your inbox is empty')} description={text(needle || unreadOnly ? 'Try another search or turn off the unread filter.' : folder === 'starred' ? 'Star a conversation to find it here.' : 'Use Compose to start a conversation.')} />}
        </div>
      </div>
    </div>
    {activeCompose && <ComposeDialog key={activeCompose.id} user={user} draft={activeCompose} saved={saved} onChange={update => setLocal(state => {
      const composeDrafts = state.composeDrafts.map(draft => draft.id === activeCompose.id ? update(draft) : draft);
      const recipient = composeDrafts.find(draft => draft.id === activeCompose.id)?.recipient;
      return { ...state, composeDrafts, contacts: recipient ? { ...state.contacts, [recipient.id]: recipient.name } : state.contacts };
    })} onBusyChange={setComposeBusy} onClose={closeCompose} onDiscard={() => { removeCompose(activeCompose.id); setComposeId(null); }} onSent={() => { removeCompose(activeCompose.id); setComposeId(null); showToast(text('Message sent'), 'success'); void reload().catch(() => setMailError('Message sent. Refresh the mailbox to see your sent conversation.')); }} />}
  </section>;
}

function MailEmpty({ title, description }: { title: string; description: string }) {
  return <div className="px-5 py-14 text-center"><Inbox size={32} className="mx-auto text-slate-400" aria-hidden="true" /><h3 className="mt-4 text-base font-medium text-ug-navy">{title}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">{description}</p></div>;
}
