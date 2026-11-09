// @vitest-environment jsdom
import { createElement as h } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryRouter, Link, RouterProvider, MemoryRouter } from 'react-router-dom';
import { UnsavedChangesGuard } from '../components/ui/UnsavedChangesGuard';
import { setupSteps, validateSetupStep } from '../components/onboarding/onboardingConfig';
import { filterThreads, parseMessage, encodeMessage, type Thread } from '../components/messages/messageModel';
import { FormField } from '../components/ui/FormField';
import { Onboarding } from '../pages/Onboarding';
import { UserRole } from '../types';
import { uiResources } from '../src/i18n/uiResources';
import { responsiveImageSources } from './responsiveImages';

vi.mock('../hooks/useUiText', () => ({ useUiText: () => (phrase: string) => phrase }));
vi.mock('../components/onboarding/useProfileSetup', () => ({ useProfileSetup: () => ({ profile: null, processing: false, error: '', warning: '', process: vi.fn() }), extractResumeText: vi.fn() }));
afterEach(cleanup);

describe('completion workflow regressions', () => {
  it('adds responsive image widths only for the known image provider', () => {
    expect(responsiveImageSources('https://images.unsplash.com/photo-1?auto=format&w=1920')).toContain('w=480');
    expect(responsiveImageSources('https://images.unsplash.com/photo-1?auto=format&w=1920')).toContain('1920w');
    expect(responsiveImageSources('https://example.test/storage/object/sign/private?token=secret')).toBeUndefined();
    expect(responsiveImageSources('/api/public-project-images/project/0')).toBeUndefined();
  });
  it('blocks SPA navigation, supports staying, and discards only after confirmation', async () => {
    const router = createMemoryRouter([
      { path: '/', element: h('div', null, h(UnsavedChangesGuard, { dirty: true }), h(Link, { to: '/other' }, 'Other page')) },
      { path: '/other', element: h('h1', null, 'Other page loaded') },
    ]);
    render(h(RouterProvider, { router }));
    fireEvent.click(screen.getByText('Other page'));
    expect(await screen.findByRole('alertdialog')).toBeTruthy();
    fireEvent.click(screen.getByText('Keep editing'));
    expect(router.state.location.pathname).toBe('/');
    fireEvent.click(screen.getByText('Other page'));
    fireEvent.click(await screen.findByText('Discard and leave'));
    await screen.findByText('Other page loaded');
    expect(router.state.location.pathname).toBe('/other');
  });

  it('keeps a blocked page open when save-before-leaving fails', async () => {
    const save = vi.fn().mockResolvedValue(false);
    const router = createMemoryRouter([{ path: '/', element: h('div', null, h(UnsavedChangesGuard, { dirty: true, onSave: save }), h(Link, { to: '/other' }, 'Other page')) }, { path: '/other', element: h('p', null, 'Left') }]);
    render(h(RouterProvider, { router }));
    fireEvent.click(screen.getByText('Other page'));
    fireEvent.click(await screen.findByText('Save and leave'));
    await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
    expect(router.state.location.pathname).toBe('/');
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(await screen.findByText('Changes could not be saved. Keep editing and try again.')).toBeTruthy();
  });

  it('associates a reusable field with its label and validation description', () => {
    render(h(FormField, { label: 'Email', type: 'email', value: 'bad', onChange: vi.fn(), error: 'Check your email', hint: 'Use your work email', required: true }));
    const input = screen.getByLabelText('Email *');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')?.split(' ')).toHaveLength(2);
  });

  it('preserves role-specific questionnaire keys and rejects missing entity selections', () => {
    const researcher = setupSteps(UserRole.Researcher, false);
    expect(researcher[0].fields.map((field) => field.key)).toContain('research_stage');
    expect(validateSetupStep(researcher[0].fields, { expertise: 'Biology', looking_for: ['Funding'], research_stage: 'prototype' })).toEqual([]);
    const entity = setupSteps(UserRole.Investor, true);
    const funding = entity.find((step) => step.key === 'model')!;
    expect(validateSetupStep(funding.fields, {})).toEqual(['collaborationVector', 'readinessVector', 'investmentRange', 'fundingStage']);
  });

  it('does not offer role reassignment during onboarding', () => {
    render(h(MemoryRouter, null, h(Onboarding, { user: { id: 'researcher', name: 'Researcher', email: 'test@example.test', role: UserRole.Researcher }, onComplete: vi.fn() })));
    expect(screen.getByText(/Contact administration to correct your account type/)).toBeTruthy();
    expect(screen.queryByRole('radio', { name: 'Investor' })).toBeNull();
    fireEvent.click(screen.getByText('Continue'));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByLabelText('Primary focus / area of expertise *').getAttribute('aria-invalid')).toBe('true');
  });

  it('keeps a conversation in inbox after the user replies and handles malformed attachments', () => {
    const thread: Thread = [
      { id: 'reply', sender_id: 'me', recipient_id: 'reviewer', project_id: 'project', user_name: 'Me', message: 'Reply', created_at: '', read: true },
      { id: 'request', sender_id: 'reviewer', recipient_id: 'me', project_id: 'project', user_name: 'Reviewer', message: 'Evidence requested', created_at: '', read: true },
    ];
    expect(filterThreads([thread], 'me', 'inbox', 'evidence')).toEqual([thread]);
    expect(parseMessage('Hello\n\n---attachments_meta---invalid').attachments).toEqual([]);
    expect(parseMessage(encodeMessage('Hi', [{ name: 'proof.pdf', url: 'https://example.test/proof', type: 'file' }])).attachments).toHaveLength(1);
  });

  it('keeps UI locale coverage and placeholders aligned', () => {
    const english = Object.keys(uiResources.en).sort();
    for (const locale of ['fr', 'ak', 'sw'] as const) {
      expect(Object.keys(uiResources[locale]).sort()).toEqual(english);
      expect(uiResources[locale]['Step {{current}} of {{total}}']).toContain('{{current}}');
      expect(uiResources[locale]['Step {{current}} of {{total}}']).toContain('{{total}}');
    }
  });
});
