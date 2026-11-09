export interface Attachment { name: string; url: string; type: 'file' | 'image' }
export interface Message {
  id: string; project_id: string | null; disclosure_id?: string | null;
  sender_id: string; recipient_id: string; user_name: string;
  message: string; status?: string | null; read: boolean; created_at: string;
  projects?: { title?: string; image_url?: string } | null;
}
export type Thread = Message[];
export const partnerId = (message: Message, userId: string) => message.sender_id === userId ? message.recipient_id : message.sender_id;
export const threadKey = (thread: Thread, userId: string) => thread[0] ? `${thread[0].project_id || 'direct'}:${partnerId(thread[0], userId)}` : '';
export const parseMessage = (raw: string): { text: string; attachments: Attachment[] } => {
  const [text, metadata] = String(raw || '').split('\n\n---attachments_meta---');
  try {
    const value: unknown = metadata ? JSON.parse(metadata) : [];
    const attachments = Array.isArray(value) ? value.filter((item): item is Attachment => Boolean(item && typeof item.name === 'string' && typeof item.url === 'string' && ['file', 'image'].includes(item.type))) : [];
    return { text, attachments };
  } catch { return { text, attachments: [] }; }
};
export const encodeMessage = (text: string, attachments: Attachment[]) => attachments.length ? `${text}\n\n---attachments_meta---${JSON.stringify(attachments)}` : text;
export const filterThreads = (threads: Thread[], userId: string, category: 'inbox' | 'sent', query: string) => threads.filter((thread) => {
  if (!thread.length || !thread.some((message) => category === 'sent' ? message.sender_id === userId : message.recipient_id === userId)) return false;
  const search = query.trim().toLocaleLowerCase();
  return !search || thread.some((message) => [message.user_name, parseMessage(message.message).text, message.projects?.title].some((value) => String(value || '').toLocaleLowerCase().includes(search)));
});

export type MailFolder = 'inbox' | 'starred' | 'sent' | 'drafts';
export interface MailRecipient { id: string; name: string; role: string }
export interface MailDraft {
  id: string; subject: string; message: string; attachments: Attachment[];
  recipient: MailRecipient | null; updatedAt: string;
  projectId?: string | null; disclosureId?: string | null;
}
export interface ReplyDraft { message: string; attachments: Attachment[]; subject: string; updatedAt: string }
export interface MailboxState {
  starred: string[]; composeDrafts: MailDraft[]; replies: Record<string, ReplyDraft>; contacts: Record<string, string>;
}
export const emptyMailboxState = (): MailboxState => ({ starred: [], composeDrafts: [], replies: {}, contacts: {} });
export const messageTime = (value: string) => { const time = Date.parse(value); return Number.isFinite(time) ? time : 0; };
export const normalizeThreads = (threads: Thread[]) => threads.filter(thread => thread.length)
  .map(thread => [...thread].sort((a, b) => messageTime(b.created_at) - messageTime(a.created_at)))
  .sort((a, b) => messageTime(b[0].created_at) - messageTime(a[0].created_at));
export const hasUnread = (thread: Thread, userId: string) => thread.some(message => !message.read && message.recipient_id === userId);
export const hasDraftContent = (draft: MailDraft) => Boolean(draft.recipient || draft.subject.trim() || draft.message.trim() || draft.attachments.length);
export const messageContent = (raw: string) => {
  const parsed = parseMessage(raw);
  const clean = parsed.text.replace(/^(?:\s*\[(?:COLLABORATION_PROPOSAL|EXPRESSION_OF_INTEREST|INDUSTRY_CHALLENGE_PROPOSAL|MATCH_SCORE|RESEARCHER_PORTFOLIO|REVEAL_REQUEST|ASSISTANTSHIP_APPLICATION|SCHOLARSHIP_APPLICATION|LAB_WORKSPACE_ACCESS)(?::[^\]]*)?\])+\s*/i, '').trim();
  const subject = clean.match(/^Subject:\s*(.+)$/im)?.[1]?.trim() || '';
  return { subject, body: subject ? clean.replace(/^Subject:\s*.+\r?\n?/im, '').trim() : clean, attachments: parsed.attachments };
};
export const threadSubject = (thread: Thread) => [...thread].reverse().map(message => messageContent(message.message).subject).find(Boolean)
  || thread.find(message => message.projects?.title)?.projects?.title || 'General inquiry';
export const participantName = (thread: Thread, userId: string, contacts: Record<string, string> = {}) =>
  thread.find(message => message.sender_id !== userId && message.user_name)?.user_name
  || contacts[partnerId(thread[0], userId)] || 'Research partner';
export const mailDate = (value: string, now = new Date()) => {
  if (!messageTime(value)) return '—';
  const date = new Date(value);
  return date.toDateString() === now.toDateString() ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
};
export const mailRowId = (key: string) => `mail-thread-${encodeURIComponent(key)}`;

export interface MessageTarget { targetId?: string | null; projectId?: string | null; recipientId?: string | null; disclosureId?: string | null }
export function findTargetThread(threads: Thread[], userId: string, target: MessageTarget) {
  if (!target.targetId && !target.projectId && !target.recipientId && !target.disclosureId) return undefined;
  const matches = threads.filter(thread => thread.some(message =>
    (!target.targetId || [message.id, message.project_id, message.sender_id, message.recipient_id, message.disclosure_id].includes(target.targetId)) &&
    (!target.projectId || message.project_id === target.projectId) &&
    (!target.recipientId || partnerId(message, userId) === target.recipientId) &&
    (!target.disclosureId || message.disclosure_id === target.disclosureId)));
  return !target.projectId && !target.disclosureId && target.recipientId
    ? matches.find(thread => thread[0].project_id === null) || matches[0]
    : matches[0];
}

export function replyDisclosureId(thread: Thread, requestedId?: string | null) {
  return requestedId && thread.some(message => message.disclosure_id === requestedId)
    ? requestedId : thread.find(message => message.disclosure_id)?.disclosure_id;
}
