import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, isLanguageLoaded, languageCode, loadLanguageAsync, type LanguageCode } from '../src/i18n';
import { useUiText } from '../hooks/useUiText';

interface LanguageSwitcherProps {
  className?: string;
  tone?: 'light' | 'dark';
}

/** Native selection stays keyboard-accessible and fits both profile cards and the footer. */
export function LanguageSwitcher({ className = '', tone = 'light' }: LanguageSwitcherProps) {
  const { i18n } = useTranslation();
  const text = useUiText();
  const id = useId();
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState('');
  const current = languageCode(i18n.language || 'en');

  const changeLanguage = async (next: LanguageCode) => {
    if (changing || next === current || !SUPPORTED_LANGUAGES.some(language => language.code === next)) return;
    setChanging(true); setError('');
    try {
      await loadLanguageAsync(next);
      if (!isLanguageLoaded(next)) throw new Error('Language could not be loaded. Please try again.');
      await i18n.changeLanguage(next);
      try { localStorage.setItem('i18nextLng', next); } catch { /* The selected language still applies to the current page. */ }
    } catch { setError('Language could not be loaded. Please try again.'); }
    finally { setChanging(false); }
  };

  return <div className={`min-w-0 space-y-1.5 ${className}`}>
    <label htmlFor={id} className={`block text-sm font-medium ${tone === 'dark' ? 'text-slate-200' : 'text-slate-600'}`}>{text('Language')}</label>
    <select id={id} value={current} onChange={event => void changeLanguage(event.target.value as LanguageCode)} disabled={changing} aria-busy={changing} aria-describedby={error ? `${id}-error` : changing ? `${id}-status` : undefined} className="min-h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 disabled:cursor-wait disabled:opacity-60 sm:text-sm">
      {SUPPORTED_LANGUAGES.map(language => <option key={language.code} value={language.code} lang={language.code}>{language.label}</option>)}
    </select>
    {changing && <p id={`${id}-status`} role="status" className={`text-xs ${tone === 'dark' ? 'text-slate-300' : 'text-slate-500'}`}>{text('Changing language…')}</p>}
    {error && <p id={`${id}-error`} role="alert" className={`text-sm ${tone === 'dark' ? 'text-red-200' : 'text-red-700 dark:text-red-300'}`}>{text(error)}</p>}
  </div>;
}

export default LanguageSwitcher;
