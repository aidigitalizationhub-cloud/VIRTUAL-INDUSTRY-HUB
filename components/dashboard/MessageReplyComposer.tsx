import { useId, useRef, type ChangeEvent } from 'react';
import { Paperclip, Image, Loader2, Trash2, X } from 'lucide-react';
import { useUiText } from '../../hooks/useUiText';

interface Props {
  label?: string;
  disabled?: boolean;
  value: string;
  onChange: (value: string) => void;
  attachments: Array<{ name: string; url: string; type: 'file' | 'image' }>;
  onRemove: (index: number) => void;
  onFile: (event: ChangeEvent<HTMLInputElement>, type: 'file' | 'image') => void;
  onSend: () => void;
  sending: boolean;
  uploading: boolean;
  placeholder: string;
  sendLabel: string;
  inputId?: string;
  variant?: 'reply' | 'compose';
  draftStatus?: string;
  onDiscard?: () => void;
}

export const MessageReplyComposer = ({ value, onChange, attachments, onRemove, onFile, onSend, sending, uploading, placeholder, sendLabel, label, disabled, inputId, variant = 'reply', draftStatus, onDiscard }: Props) => {
  const text = useUiText();
  const generatedId = useId();
  const id = inputId || generatedId;
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  return <section className={`flex min-h-0 min-w-0 flex-col bg-white ${variant === 'reply' ? 'rounded-xl border border-slate-300' : 'flex-1'}`}>
    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-4">
    <label className="sr-only" htmlFor={id}>{label || text('Reply message')}</label>
    <textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} rows={variant === 'compose' ? 8 : 4} maxLength={10000} disabled={sending} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !disabled && !sending && !uploading && (value.trim() || attachments.length)) { event.preventDefault(); onSend(); } }} className={`w-full border-0 bg-white p-1 text-base leading-relaxed text-slate-700 outline-offset-0 sm:text-sm ${variant === 'compose' ? 'min-h-32 resize-none' : 'max-h-72 min-h-24 resize-y'}`} />
    {attachments.length > 0 && <ul className="flex flex-wrap gap-2">{attachments.map((attachment, index) => <li key={`${attachment.url}-${index}`} className="flex max-w-full items-center rounded-lg border border-slate-200 pl-3 text-xs text-slate-600"><span className="max-w-44 truncate">{attachment.name}</span><button type="button" aria-label={`Remove attachment ${attachment.name}`} disabled={sending} onClick={() => onRemove(index)} className="flex min-h-11 min-w-11 items-center justify-center"><X size={14} /></button></li>)}</ul>}
    {uploading && <p role="status" className="text-xs text-slate-600">{text('Uploading attachment…')}</p>}
    </div>
    <div className="flex shrink-0 flex-wrap items-center gap-1 border-t border-slate-100 px-3 py-2 sm:gap-2">
      <button type="button" disabled={disabled || sending || uploading || (!value.trim() && !attachments.length)} onClick={onSend} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">{sending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}{sending ? text('Sending…') : sendLabel}</button>
      <div className="flex gap-0.5">
        <input ref={fileRef} type="file" className="hidden" onChange={(event) => onFile(event, 'file')} />
        <input ref={imageRef} type="file" accept="image/*" className="hidden" onChange={(event) => onFile(event, 'image')} />
        <button type="button" aria-label={text('Attach file')} disabled={uploading || sending} onClick={() => fileRef.current?.click()} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><Paperclip size={18} /></button>
        <button type="button" aria-label={text('Attach image')} disabled={uploading || sending} onClick={() => imageRef.current?.click()} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><Image size={18} /></button>
      </div>
      {draftStatus && <span className="ml-auto hidden text-xs text-slate-500 sm:block">{draftStatus}</span>}
      {onDiscard && <button type="button" aria-label={text('Discard draft')} disabled={sending || uploading || (!value.trim() && !attachments.length)} onClick={onDiscard} className="ml-auto flex min-h-11 min-w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-50 sm:ml-0"><Trash2 size={18} aria-hidden="true" /></button>}
    </div>
  </section>;
};
