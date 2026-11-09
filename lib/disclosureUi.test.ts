// @vitest-environment jsdom
import { createElement as h } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectDisclosureWizard } from '../components/disclosure/ProjectDisclosureWizard';
import { DisclosureReply } from '../components/disclosure/DisclosureReply';

const mocks = vi.hoisted(() => ({ get: vi.fn(), updateAnswers: vi.fn(), submit: vi.fn(), getCurrentProfile: vi.fn(), submitEOI: vi.fn() }));
vi.mock('../services/ipDisclosureService', () => ({ IpDisclosureService: mocks }));
vi.mock('../services/storageService', () => ({ StorageService: mocks }));
vi.mock('../hooks/useUiText', () => ({ useUiText: () => (phrase: string) => phrase }));
vi.mock('../components/disclosure/DisclosureQuestions', () => ({ DisclosureQuestions: ({ onChange }: any) => h('button', { onClick: () => onChange({ possible_ip: { value: 'yes' } }) }, 'Answer question') }));
vi.mock('../components/disclosure/DisclosurePolicy', () => ({ DisclosurePolicy: () => h('p', null, 'Policy') }));

afterEach(cleanup);
beforeEach(() => {
  vi.resetAllMocks();
  mocks.get.mockResolvedValue({ answers: {}, route: 'tto_review' });
  mocks.getCurrentProfile.mockResolvedValue({ name: 'Test researcher' });
  mocks.updateAnswers.mockResolvedValue({});
  mocks.submitEOI.mockResolvedValue({});
});

describe('disclosure workflow UI', () => {
  it('blocks editing after load failure and allows retry', async () => {
    mocks.get.mockRejectedValueOnce(new Error('offline'));
    render(h(ProjectDisclosureWizard, { disclosureId: 'case-1', onSubmitted: vi.fn() }));
    await screen.findByText('Draft unavailable');
    expect(screen.queryByText('Answer question')).toBeNull();
    fireEvent.click(screen.getByText('Try again'));
    await screen.findByText('Answer question');
  });

  it('saves incomplete answers without attempting final submission', async () => {
    render(h(ProjectDisclosureWizard, { disclosureId: 'case-1', onSubmitted: vi.fn() }));
    fireEvent.click(await screen.findByText('Answer question'));
    fireEvent.click(screen.getByText('Save draft'));
    await screen.findByText('Draft answers saved. You can return later to continue.');
    expect(mocks.updateAnswers).toHaveBeenCalledWith('case-1', { possible_ip: { value: 'yes' } });
    expect(mocks.submit).not.toHaveBeenCalled();
  });

  it('preserves reply text after failure and sends disclosure context on retry', async () => {
    mocks.submitEOI.mockRejectedValueOnce(new Error('Connection interrupted'));
    render(h(DisclosureReply, { disclosureId: 'case-1', projectId: 'project-1', recipientId: 'reviewer-1' }));
    const input = screen.getByLabelText('Reply to the reviewer') as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: 'Here is my clarification.' } });
    fireEvent.click(screen.getByText('Send reply'));
    await screen.findByText('Connection interrupted');
    expect(input.value).toBe('Here is my clarification.');
    fireEvent.click(screen.getByText('Send reply'));
    await waitFor(() => expect(input.value).toBe(''));
    expect(mocks.submitEOI).toHaveBeenLastCalledWith('project-1', '', 'Here is my clarification.', 'reviewer-1', 'expressions_of_interest', 'case-1');
  });
});
