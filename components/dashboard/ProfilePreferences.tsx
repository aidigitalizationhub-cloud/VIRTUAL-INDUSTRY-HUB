import { useId } from 'react';
import LanguageSwitcher from '../LanguageSwitcher';
import { useSystemTheme, type ThemeMode } from '../../hooks/useSystemTheme';
import { useUiText } from '../../hooks/useUiText';

export function ProfilePreferences() {
  const id = useId();
  const text = useUiText();
  const { themeMode, setThemeMode } = useSystemTheme();
  return <section aria-labelledby={`${id}-title`} className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
    <div><h3 id={`${id}-title`} className="text-base font-semibold text-ug-navy">{text('Preferences')}</h3><p className="mt-1 text-xs leading-relaxed text-slate-500">{text('Changes apply immediately on this device.')}</p></div>
    <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-1">
      <LanguageSwitcher />
      <div className="min-w-0 space-y-1.5"><label htmlFor={`${id}-appearance`} className="block text-sm font-medium text-slate-600">{text('Appearance')}</label><select id={`${id}-appearance`} value={themeMode} onChange={event => setThemeMode(event.target.value as ThemeMode)} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 sm:text-sm">
        <option value="light">{text('Light')}</option><option value="dark">{text('Dark')}</option><option value="system">{text('System')}</option>
      </select></div>
    </div>
  </section>;
}
