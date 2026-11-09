import { Paperclip, Star } from 'lucide-react';
import { hasUnread, mailDate, mailRowId, messageContent, participantName, threadKey, threadSubject, type MailFolder, type ReplyDraft, type Thread } from './messageModel';
import { useUiText } from '../../hooks/useUiText';

export const ThreadList = ({ threads, userId, folder, checked, starred, drafts, contacts, onSelect, onCheck, onStar }: {
  threads: Thread[]; userId: string; folder: MailFolder; checked: Set<string>; starred: Set<string>; drafts: Record<string, ReplyDraft>; contacts: Record<string, string>;
  onSelect: (thread: Thread) => void; onCheck: (key: string) => void; onStar: (key: string) => void;
}) => {
  const text = useUiText();
  return <ul aria-label={text('Conversations')} className="divide-y divide-slate-200">{threads.map((thread) => {
    const key = threadKey(thread, userId);
    const latest = folder === 'sent' ? thread.find(message => message.sender_id === userId) || thread[0] : thread[0];
    const content = messageContent(latest.message);
    const unread = hasUnread(thread, userId);
    const subject = threadSubject(thread);
    const draft = drafts[key];
    const date = draft?.updatedAt || latest.created_at;
    return <li key={key} className={`group flex min-w-0 items-center px-1 transition-colors sm:px-2 ${checked.has(key) ? 'bg-blue-50' : unread ? 'bg-white' : 'bg-slate-50'} hover:shadow-[inset_0_-1px_0_#cbd5e1]`}>
      <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center"><input type="checkbox" aria-label={`${text('Select conversation')}: ${subject}`} checked={checked.has(key)} onChange={() => onCheck(key)} className="h-4 w-4 accent-blue-700" /></label>
      <button type="button" aria-label={`${text(starred.has(key) ? 'Unstar conversation' : 'Star conversation')}: ${subject}`} aria-pressed={starred.has(key)} onClick={() => onStar(key)} className={`flex min-h-11 min-w-11 items-center justify-center rounded-full ${starred.has(key) ? 'text-amber-600' : 'text-slate-500 hover:bg-slate-100'}`}><Star size={18} className={starred.has(key) ? 'fill-current' : ''} aria-hidden="true" /></button>
      <button id={mailRowId(key)} type="button" aria-label={`${text('Open conversation')}: ${subject}`} onClick={() => onSelect(thread)} className="min-h-20 min-w-0 flex-1 px-2 py-3 text-left sm:min-h-14 sm:py-2 xl:flex xl:items-center xl:gap-4">
        <span className="flex min-w-0 items-center justify-between gap-2 xl:w-40 xl:shrink-0"><span className={`min-w-0 truncate text-sm ${unread ? 'font-semibold text-ug-navy' : 'text-slate-700'}`}>{folder === 'sent' ? `${text('To')}: ` : ''}{participantName(thread, userId, contacts)}{thread.length > 1 && <span className="ml-1 font-normal text-slate-500">({thread.length})</span>}</span><time dateTime={date || undefined} className={`shrink-0 text-xs xl:hidden ${unread ? 'font-semibold text-ug-navy' : 'text-slate-500'}`}>{mailDate(date)}</time></span>
        <span className="mt-1 block min-w-0 flex-1 xl:mt-0 xl:truncate"><span className={`block truncate text-sm xl:inline ${unread ? 'font-semibold text-ug-navy' : 'text-slate-700'}`}>{subject}</span><span className="hidden px-1 text-slate-400 xl:inline">—</span><span className="block truncate text-sm text-slate-500 xl:inline">{draft && <span className="mr-1 font-medium text-red-700 dark:text-red-300">{text('Draft')}</span>}{draft ? draft.message || text('Attachment') : `${latest.sender_id === userId ? `${text('You')}: ` : ''}${content.body.replace(/\s+/g, ' ') || text('Attachment')}`}</span></span>
        <span className="hidden shrink-0 items-center gap-3 xl:flex">{(draft?.attachments.length || content.attachments.length) > 0 && <Paperclip size={15} className="text-slate-500" aria-label={text('Has attachments')} />}<time dateTime={date || undefined} className={`w-16 text-right text-xs ${unread ? 'font-semibold text-ug-navy' : 'text-slate-500'}`}>{mailDate(date)}</time></span>
      </button>
    </li>;
  })}</ul>;
};
