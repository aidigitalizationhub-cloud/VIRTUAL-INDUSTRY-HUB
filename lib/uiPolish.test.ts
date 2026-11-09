// @vitest-environment jsdom
import { createElement as h } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ImageWithFallback from '../components/ImageWithFallback';
import { useSystemTheme } from '../hooks/useSystemTheme';
import { RouteStatus } from '../components/RouteStatus';
import NotFound from '../pages/NotFound';

afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.clear(); });
const ThemeProbe = ({ id }: { id: string }) => {
  const { effectiveTheme, toggleTheme } = useSystemTheme();
  return h('button', { onClick: toggleTheme }, `${id}: ${effectiveTheme}`);
};

describe('theme, image, and route polish', () => {
  it('recovers from a failed source when a new source arrives', () => {
    const { rerender } = render(h(ImageWithFallback, { src: '/first.png', alt: 'Project', fallbackSrc: '/fallback.svg' }));
    fireEvent.error(screen.getByAltText('Project'));
    expect(screen.getByAltText('Project').getAttribute('src')).toBe('/fallback.svg');
    rerender(h(ImageWithFallback, { src: '/replacement.png', alt: 'Project', fallbackSrc: '/fallback.svg' }));
    expect(screen.getByAltText('Project').getAttribute('src')).toBe('/replacement.png');
    expect(screen.getByAltText('Project').getAttribute('loading')).toBe('lazy');
  });

  it('synchronizes multiple theme controls and the document', () => {
    localStorage.setItem('ug_vih_theme_preference', 'light');
    render(h('div', null, h(ThemeProbe, { id: 'Desktop' }), h(ThemeProbe, { id: 'Mobile' })));
    fireEvent.click(screen.getByText('Desktop: light'));
    expect(screen.getByText('Mobile: dark')).toBeTruthy();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    fireEvent.click(screen.getByText('Mobile: dark'));
    expect(screen.getByText('Desktop: light')).toBeTruthy();
  });

  it('exposes offline recovery feedback and clears it after reconnecting', () => {
    const online = vi.spyOn(navigator, 'onLine', 'get');
    online.mockReturnValue(false);
    render(h(MemoryRouter, { initialEntries: ['/projects'] }, h(RouteStatus)));
    expect(screen.getByText(/You appear to be offline/)).toBeTruthy();
    expect(document.title).toBe('Research projects | UG Virtual Industry Hub');
    online.mockReturnValue(true);
    act(() => window.dispatchEvent(new Event('online')));
    expect(screen.queryByText(/You appear to be offline/)).toBeNull();
  });

  it('offers usable navigation from the Not Found page', () => {
    render(h(MemoryRouter, null, h(NotFound)));
    expect(screen.getByRole('heading', { name: /couldn’t find/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Browse projects' }).getAttribute('href')).toBe('/projects');
  });
});
