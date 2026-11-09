import { useEffect, useState } from 'react';
import { emptyMailboxState, hasDraftContent, type Attachment, type MailboxState, type MailDraft, type ReplyDraft } from './messageModel';

const attachments = (value: unknown): Attachment[] => Array.isArray(value) ? value.filter((item): item is Attachment => Boolean(item && typeof item.name === 'string' && typeof item.url === 'string' && ['file', 'image'].includes(item.type))) : [];

function readMailbox(key: string): MailboxState {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '{}');
    const composeDrafts: MailDraft[] = Array.isArray(raw.composeDrafts) ? raw.composeDrafts.filter((draft: any) => draft && typeof draft.id === 'string' && typeof draft.subject === 'string' && typeof draft.message === 'string').map((draft: any) => ({
      id: draft.id, subject: draft.subject, message: draft.message, updatedAt: typeof draft.updatedAt === 'string' ? draft.updatedAt : '',
      attachments: attachments(draft.attachments), recipient: draft.recipient && typeof draft.recipient.id === 'string' && typeof draft.recipient.name === 'string' ? { id: draft.recipient.id, name: draft.recipient.name, role: String(draft.recipient.role || '') } : null,
      projectId: typeof draft.projectId === 'string' ? draft.projectId : null, disclosureId: typeof draft.disclosureId === 'string' ? draft.disclosureId : null,
    })) : [];
    const replies: Record<string, ReplyDraft> = {};
    for (const [id, draft] of Object.entries(raw.replies || {}) as Array<[string, any]>) {
      if (draft && typeof draft.message === 'string') replies[id] = { message: draft.message, subject: String(draft.subject || 'Reply'), updatedAt: String(draft.updatedAt || ''), attachments: attachments(draft.attachments) };
    }
    const contacts: Record<string, string> = {};
    for (const [id, name] of Object.entries(raw.contacts || {})) if (typeof name === 'string') contacts[id] = name;
    return { starred: Array.isArray(raw.starred) ? raw.starred.filter((id: unknown) => typeof id === 'string') : [], composeDrafts, replies, contacts };
  } catch { return emptyMailboxState(); }
}

/** Account-scoped UI preferences and drafts; message delivery still uses the existing API. */
export function useMailboxState(userId: string) {
  const key = `ug-vih-mailbox:${userId}`;
  const [state, setState] = useState(() => readMailbox(key));
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify({ ...state, composeDrafts: state.composeDrafts.filter(hasDraftContent) })); setSaved(true); }
    catch { setSaved(false); }
  }, [key, state]);
  return { state, setState, saved };
}
