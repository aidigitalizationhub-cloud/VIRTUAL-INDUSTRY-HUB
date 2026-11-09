import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  options?: ReadonlyArray<{ value: string; label: string }>;
  children?: ReactNode;
}

export const FormField = ({ label, hint, error, value, onChange, multiline, options, children, id: suppliedId, required, ...props }: Props) => {
  const generatedId = useId();
  const id = suppliedId || generatedId;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  const common = { id, required, value, 'aria-describedby': describedBy, 'aria-invalid': error ? true as const : undefined,
    className: `w-full min-h-11 rounded-xl border bg-white p-3 text-base sm:text-sm text-slate-700 focus:border-ug-teal ${error ? 'border-red-600' : 'border-slate-300'}` };
  return <div className="space-y-2">
    <label htmlFor={id} className="block text-sm font-semibold text-ug-navy">{label}{required && <span aria-hidden="true"> *</span>}</label>
    {hint && <p id={`${id}-hint`} className="text-xs leading-5 text-slate-600">{hint}</p>}
    {multiline ? <textarea {...common} disabled={props.disabled} maxLength={props.maxLength} placeholder={props.placeholder} rows={4} onChange={(event) => onChange(event.target.value)} />
      : options ? <select {...common} disabled={props.disabled} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
        : <input {...props} {...common} onChange={(event) => onChange(event.target.value)} />}
    {children}
    {error && <p id={`${id}-error`} className="text-sm text-red-700 dark:text-red-300">{error}</p>}
  </div>;
};
