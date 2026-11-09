// @vitest-environment jsdom
import { createElement as h, useRef, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { MobileNav } from '../components/dashboard/DashboardNavigation';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const DialogHarness = () => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(open, ref, () => setOpen(false));
  return h('div', null,
    h('button', { onClick: () => setOpen(true) }, 'Open'),
    open && h('div', { ref, role: 'dialog', tabIndex: -1 }, h('button', null, 'First'), h('button', null, 'Last')),
  );
};

describe('accessible UI interactions', () => {
  it('contains dialog keyboard focus, closes on Escape, and restores the trigger', () => {
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    render(h(DialogHarness));
    const trigger = screen.getByText('Open');
    trigger.focus();
    fireEvent.click(trigger);
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByText('First'));
    screen.getByText('Last').focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByText('First'));
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(screen.getByText('Last'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('uses router location rather than browser pathname for mobile admin selection', () => {
    render(h(MemoryRouter, { initialEntries: ['/dashboard/admin/projects'] }, h(MobileNav, {
      role: 'Super Admin', activeTab: 'overview', setActiveTab: vi.fn(), unreadCount: 0, onNavigate: vi.fn(),
    })));
    expect(screen.getByRole('button', { name: 'dashboard.projectScreener' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('button', { name: 'dashboard.users' }).hasAttribute('aria-current')).toBe(false);
  });
});
