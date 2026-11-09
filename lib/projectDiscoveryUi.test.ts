// @vitest-environment jsdom
import { createElement as h } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import Projects from '../pages/Projects';
import { MessageReplyComposer } from '../components/dashboard/MessageReplyComposer';
import { StorageService } from '../services/storageService';

vi.mock('../services/storageService', () => ({ StorageService: { getProjects: vi.fn().mockResolvedValue([]) } }));
vi.mock('../lib/auth-client', () => ({ getAuthUser: vi.fn().mockResolvedValue(null) }));
vi.mock('../contexts/ToastContext', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('../services/translationService', () => ({ useTranslatedText: (value: string) => value }));
vi.mock('../components/Tr', () => ({ Tr: ({ text }: { text: string }) => text }));
vi.mock('../hooks/useUiText', () => ({ useUiText: () => (phrase: string) => phrase }));
afterEach(cleanup);
const LocationProbe = () => h('output', { 'aria-label': 'Current URL' }, useLocation().search);

describe('project discovery and shared message composer', () => {
  it('shows a failure rather than empty results and retries the load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(StorageService.getProjects).mockRejectedValueOnce(new Error('offline'));
    render(h(MemoryRouter, null, h(Projects)));
    await screen.findByText('Projects could not be loaded');
    expect(screen.queryByText('No results found')).toBeNull();
    fireEvent.click(screen.getByText('Try again'));
    await screen.findByText('No results found');
    expect(StorageService.getProjects).toHaveBeenCalledWith({ throwOnError: true });
    vi.restoreAllMocks();
  });
  it('restores a shared search URL and clears all filters together', async () => {
    render(h(MemoryRouter, { initialEntries: ['/projects?q=diagnostics&stage=Concept&sort=oldest'] }, h('div', null, h(Projects), h(LocationProbe))));
    await screen.findByText('No results found');
    expect((screen.getByLabelText('Search research projects') as HTMLInputElement).value).toBe('diagnostics');
    fireEvent.click(screen.getByText('Clear search and filters'));
    expect(screen.getByLabelText('Current URL').textContent).toBe('');
    expect((screen.getByLabelText('Search research projects') as HTMLInputElement).value).toBe('');
  });

  it('prevents sending during attachment upload and exposes named removal', () => {
    const remove = vi.fn();
    render(h(MessageReplyComposer, { value: 'Reply', onChange: vi.fn(), attachments: [{ name: 'evidence.pdf', url: '/evidence', type: 'file' }], onRemove: remove, onFile: vi.fn(), onSend: vi.fn(), sending: false, uploading: true, placeholder: 'Reply', sendLabel: 'Send message' }));
    expect((screen.getByText('Send message') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Remove attachment evidence.pdf' }));
    expect(remove).toHaveBeenCalledWith(0);
  });
});
