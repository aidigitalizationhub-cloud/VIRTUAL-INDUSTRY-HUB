import { describe, expect, it } from 'vitest';
import { disclosureWorkspacePath, messagesWorkspacePath } from './workspaceLinks';

describe('dashboard contextual links', () => {
  it('preserves a project request target without inventing a disclosure ID', () => {
    const url = new URL(disclosureWorkspacePath({ projectId: 'project-1', section: 'requests' }), 'https://example.test');
    expect(url.pathname).toBe('/dashboard/disclosures');
    expect(url.searchParams.get('project')).toBe('project-1');
    expect(url.searchParams.get('section')).toBe('requests');
    expect(url.searchParams.has('disclosure')).toBe(false);
  });
  it('carries both the reviewer and disclosure into Messages', () => {
    const url = new URL(messagesWorkspacePath({ projectId: 'project-1', recipientId: 'reviewer-2', disclosureId: 'case-3' }), 'https://example.test');
    expect(Object.fromEntries(url.searchParams)).toEqual({ project: 'project-1', recipient: 'reviewer-2', disclosure: 'case-3' });
    expect(messagesWorkspacePath({ targetId: 'all' })).toBe('/dashboard/messages');
  });
  it('encodes targets and prefers a known disclosure over a project-only selection', () => {
    const url = new URL(disclosureWorkspacePath({ disclosureId: 'case/with?reserved', projectId: 'project-1' }), 'https://example.test');
    expect(url.searchParams.get('disclosure')).toBe('case/with?reserved');
    expect(url.searchParams.has('project')).toBe(false);
  });
});
