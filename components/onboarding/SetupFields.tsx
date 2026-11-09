import { useId, useState } from 'react';
import { FormField } from '../ui/FormField';
import { Button } from '../ui/Button';
import type { Answers, SetupField } from './onboardingConfig';
import { useUiText } from '../../hooks/useUiText';

const Choices = ({ field, value, onChange, error }: { field: SetupField; value: string[]; onChange: (values: string[]) => void; error: boolean }) => {
  const [custom, setCustom] = useState('');
  const id = useId();
  const text = useUiText();
  const values = [...new Set([...(field.options || []).map((option) => option.value), ...value])];
  const add = () => { if (custom.trim()) { onChange([...new Set([...value, custom.trim()])]); setCustom(''); } };
  return <fieldset aria-describedby={error ? `${id}-error` : undefined} className="space-y-3 rounded-xl border border-slate-200 p-4">
    <legend className="px-1 text-sm font-semibold text-ug-navy">{text(field.label)} *</legend>
    <div className="grid gap-2 sm:grid-cols-2">{values.map((option) => <label key={option} className="flex min-h-11 items-center gap-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700"><input type="checkbox" checked={value.includes(option)} onChange={() => onChange(value.includes(option) ? value.filter((item) => item !== option) : [...value, option])} />{text(option)}</label>)}</div>
    {field.custom && <div className="flex flex-wrap items-end gap-2"><div className="min-w-0 flex-1"><FormField label={text('Add another option')} value={custom} onChange={setCustom} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add(); } }} /></div><Button variant="secondary" disabled={!custom.trim()} onClick={add}>{text('Add')}</Button></div>}
    {error && <p id={`${id}-error`} className="text-sm text-red-700 dark:text-red-300">{text('Choose at least one option.')}</p>}
  </fieldset>;
};

export const SetupFields = ({ fields, answers, onChange, errors }: { fields: SetupField[]; answers: Answers; onChange: (key: string, value: Answers[string]) => void; errors: string[] }) => {
  const text = useUiText();
  return <div className="space-y-5">{fields.map((field) => field.type === 'multi' ? <Choices key={field.key} field={field} value={Array.isArray(answers[field.key]) ? answers[field.key] as string[] : []} onChange={(values) => onChange(field.key, values)} error={errors.includes(field.key)} />
    : field.type === 'checkbox' ? <label key={field.key} className="flex min-h-11 items-center gap-3 text-sm text-ug-navy"><input type="checkbox" checked={Boolean(answers[field.key])} onChange={(event) => onChange(field.key, event.target.checked)} />{text(field.label)}</label>
      : <FormField key={field.key} id={`setup-${field.key}`} label={text(field.label)} value={String(answers[field.key] || '')} onChange={(value) => onChange(field.key, value)} multiline={field.type === 'textarea'} type={field.type === 'textarea' ? 'text' : field.type || 'text'} required={field.required} options={field.options?.map((option) => ({ ...option, label: text(option.label) }))} autoComplete={field.type === 'email' ? 'email' : field.type === 'tel' ? 'tel' : field.type === 'url' ? 'url' : undefined} hint={field.type === 'url' ? text('Include https:// in the website address.') : undefined} error={errors.includes(field.key) ? text('Check this field before continuing.') : undefined} />)}</div>;
};
