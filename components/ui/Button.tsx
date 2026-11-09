import type { ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  pending?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
};

export const Button = ({ pending, disabled, variant = 'primary', children, className = '', type = 'button', ...props }: ButtonProps) => (
  <button {...props} type={type} disabled={disabled || pending} aria-busy={pending || undefined}
    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
      variant === 'danger' ? 'bg-red-700 text-white hover:bg-red-800' : variant === 'secondary'
        ? 'border border-slate-300 bg-white text-ug-navy hover:bg-slate-100'
        : 'bg-ug-navy text-white hover:bg-ug-teal'
    } ${className}`}>
    {pending && <Loader2 aria-hidden="true" size={16} className="animate-spin" />}{children}
  </button>
);
