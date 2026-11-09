import { useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { StorageService } from '../../services/storageService';
import type { Attachment } from './messageModel';
import { useUiText } from '../../hooks/useUiText';
import ImageWithFallback from '../ImageWithFallback';

export function MailAttachment({ attachment }: { attachment: Attachment }) {
  const text = useUiText();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState('');
  const open = async () => {
    if (opening) return;
    setOpening(true); setError('');
    const tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    try {
      if (!attachment.url || (/^[a-z][a-z0-9+.-]*:/i.test(attachment.url) && !/^https?:\/\//i.test(attachment.url))) throw new Error('Attachment link unavailable');
      const url = await StorageService.getSignedUrl(attachment.url);
      if (!/^https?:\/\//i.test(url)) throw new Error('Attachment link unavailable');
      if (!tab) throw new Error('Allow pop-ups to open this attachment.');
      tab.location.href = url;
    } catch (error) { tab?.close(); setError(error instanceof Error ? error.message : 'Attachment could not be opened. Try again.'); }
    finally { setOpening(false); }
  };
  return <li className="min-w-0 max-w-full rounded-xl border border-slate-200 bg-slate-50">
    {attachment.type === 'image' && /^https?:\/\//i.test(attachment.url) && <ImageWithFallback src={attachment.url} alt={attachment.name} className="max-h-44 w-full rounded-t-xl object-contain" />}
    <button type="button" disabled={opening} onClick={() => void open()} aria-label={`${text('Open attachment')}: ${attachment.name}`} className="flex min-h-14 w-full items-center gap-3 p-3 text-left text-sm text-slate-700 disabled:opacity-60">{opening ? <Loader2 size={20} className="shrink-0 animate-spin" aria-hidden="true" /> : <FileText size={20} className="shrink-0 text-slate-500" aria-hidden="true" />}<span className="min-w-0 break-words">{attachment.name}</span></button>
    {error && <p role="alert" className="px-3 pb-3 text-xs text-red-700 dark:text-red-300">{text(error)}</p>}
  </li>;
}
