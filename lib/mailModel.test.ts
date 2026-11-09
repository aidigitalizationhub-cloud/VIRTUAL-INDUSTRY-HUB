import { describe, expect, it } from 'vitest';
import { encodeMessage, findTargetThread, messageContent, normalizeThreads, participantName, replyDisclosureId, threadKey, threadSubject, type Message } from '../components/messages/messageModel';

const message = (patch: Partial<Message> = {}): Message => ({ id: 'message', project_id: 'project', disclosure_id: 'disclosure', sender_id: 'reviewer', recipient_id: 'me', user_name: 'Reviewer', message: 'Subject: Validation results\n\nPlease review the evidence.', created_at: '2026-01-01T10:00:00Z', read: false, ...patch });

describe('mail presentation', () => {
  it('keeps the subject and sender context when a newer reply has no subject', () => {
    const threads = normalizeThreads([[message(), message({ id: 'reply', sender_id: 'me', recipient_id: 'reviewer', user_name: 'My name', message: 'Here are the results.', created_at: '2026-01-02T10:00:00Z' })]]);
    expect(threads[0][0].id).toBe('reply');
    expect(threadSubject(threads[0])).toBe('Validation results');
    expect(participantName(threads[0], 'me')).toBe('Reviewer');
    expect(threadKey(threads[0], 'me')).toBe('project:reviewer');
  });
  it('shows a readable proposal body without losing attachment metadata', () => {
    const raw = encodeMessage('[INDUSTRY_CHALLENGE_PROPOSAL][MATCH_SCORE: 88%]\n\nSubject: Pilot proposal\n\nI can support the pilot.', [{ name: 'evidence.pdf', url: 'projects/evidence.pdf', type: 'file' }]);
    expect(messageContent(raw)).toEqual({ subject: 'Pilot proposal', body: 'I can support the pilot.', attachments: [{ name: 'evidence.pdf', url: 'projects/evidence.pdf', type: 'file' }] });
  });
  it('uses known contacts for sent-only conversations and sorts bad timestamps last', () => {
    const sent = message({ id: 'sent', project_id: null, sender_id: 'me', recipient_id: 'partner', user_name: 'My name' });
    expect(participantName([sent], 'me', { partner: 'Industry colleague' })).toBe('Industry colleague');
    const sorted = normalizeThreads([[], [message({ id: 'invalid', created_at: 'not-a-date' })], [sent]]);
    expect(sorted.map(thread => thread[0].id)).toEqual(['sent', 'invalid']);
  });
  it('selects the requested reviewer and case rather than another thread for the project', () => {
    const wrong = [message({ id: 'wrong', sender_id: 'other-reviewer' })];
    const right = [message({ id: 'new-case', disclosure_id: 'another-case' }), message({ id: 'target', disclosure_id: 'case-2' })];
    const found = findTargetThread([wrong, right], 'me', { projectId: 'project', recipientId: 'reviewer', disclosureId: 'case-2' });
    expect(found).toBe(right);
    expect(replyDisclosureId(right, 'case-2')).toBe('case-2');
    expect(replyDisclosureId(right, 'not-in-thread')).toBe('another-case');
    expect(findTargetThread([wrong, right], 'me', {})).toBeUndefined();
  });
});
