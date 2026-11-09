import { useTranslation } from 'react-i18next';

/** Phrase keys keep legacy UI copy translatable while it migrates to named domain keys. */
export const useUiText = () => {
  const { t } = useTranslation('ui');
  return (phrase: string, values: Record<string, string | number> = {}): string => String(t(phrase, {
    ...values, defaultValue: phrase, keySeparator: false, nsSeparator: false,
  }));
};
