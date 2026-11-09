import { isRevealRequestMessage } from '../../lib/messageUtils';
import { useUiText } from '../../hooks/useUiText';
import { ChevronDown, Reply } from 'lucide-react';
import { Button } from '../ui/Button';
import { mailDate, messageContent, type Message, type Thread } from './messageModel';
import { MailAttachment } from './MailAttachment';

export const MessageThread = ({ thread, userId, actingId, onDecision, onReply }: { thread: Thread; userId: string; actingId: string | null; onDecision: (message: Message, allow: boolean) => void; onReply: () => void }) => {
  const text = useUiText();
  return <ol aria-label={text('Conversation')} className="divide-y divide-slate-200">{[...thread].reverse().map((message, index) => {
    const own = message.sender_id === userId;
    const body = messageContent(message.message);
    const sender = own ? text('You') : message.user_name || text('Research partner');
    return <li key={message.id} className="min-w-0"><details open={thread.length <= 3 || index === thread.length - 1} className="group min-w-0 bg-white">
      <summary className="flex min-h-16 cursor-pointer list-none items-start gap-3 px-4 py-4 focus-visible:outline-2 focus-visible:outline-blue-600 sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600 sm:flex" aria-hidden="true">{sender.slice(0, 1).toUpperCase()}</span>
        <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold text-ug-navy">{sender}</span><span className="mt-0.5 block truncate text-xs text-slate-500 group-open:hidden">{body.body || text('Attachment')}</span><span className="mt-0.5 hidden text-xs text-slate-500 group-open:block">{own ? text('to research partner') : text('to me')}</span></span>
        <time dateTime={message.created_at || undefined} title={message.created_at ? new Date(message.created_at).toLocaleString() : undefined} className="shrink-0 text-xs text-slate-500">{mailDate(message.created_at)}</time><ChevronDown size={16} className="shrink-0 text-slate-500 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
      </summary>
      <article className="min-w-0 space-y-4 px-4 pb-5 text-slate-700 sm:pl-[4.5rem] sm:pr-6">
      <p className="whitespace-pre-wrap break-words text-sm leading-7 [overflow-wrap:anywhere]">{body.body}</p>
      {body.attachments.length > 0 && <ul aria-label={text('Attachments')} className="grid min-w-0 gap-3 sm:grid-cols-2">{body.attachments.map((attachment, index) => <MailAttachment key={`${attachment.url}-${index}`} attachment={attachment} />)}</ul>}
      {isRevealRequestMessage(message.message) && <div className="border-t border-current/20 pt-3">{!message.status || message.status === 'pending' ? message.recipient_id === userId ? <div className="flex flex-wrap gap-2"><Button pending={actingId === message.id} disabled={Boolean(actingId)} onClick={() => onDecision(message, true)}>{text('Accept request')}</Button><Button variant="danger" disabled={Boolean(actingId)} onClick={() => onDecision(message, false)}>{text('Decline')}</Button></div> : <p className="text-sm">{text('Access request pending')}</p> : <p className="text-sm">{text(message.status.startsWith('released') ? 'Access granted' : 'Access declined')}</p>}</div>}
      <button type="button" onClick={onReply} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"><Reply size={17} aria-hidden="true" />{text('Reply')}</button>
    </article></details></li>;
  })}</ol>;
};
