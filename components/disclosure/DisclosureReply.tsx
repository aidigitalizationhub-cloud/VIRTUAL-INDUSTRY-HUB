import { useId, useState } from 'react';
import { StorageService } from '../../services/storageService';
import { Button } from '../ui/Button';

export const DisclosureReply = ({ disclosureId, projectId, recipientId }: { disclosureId: string; projectId: string; recipientId: string }) => {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const id = useId();
  const send = async () => {
    if (!message.trim() || sending) return;
    setSending(true); setError(''); setSent(false);
    try {
      await StorageService.submitEOI(projectId, '', message.trim(), recipientId, 'expressions_of_interest', disclosureId);
      setMessage(''); setSent(true);
    } catch (error: any) { setError(error?.message || 'Reply could not be sent. Your text has been kept.'); }
    finally { setSending(false); }
  };
  return <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <label htmlFor={id} className="block text-sm font-semibold text-ug-navy">Reply to the reviewer</label>
    <p id={`${id}-hint`} className="text-xs text-slate-600">Your reply stays linked to this disclosure and is also available in Messages.</p>
    <textarea id={id} aria-describedby={`${id}-hint`} value={message} onChange={(event) => { setMessage(event.target.value); setSent(false); }} disabled={sending} rows={3} maxLength={10000} className="disclosure-input" />
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {sent && <p role="status" className="text-sm text-emerald-800 dark:text-emerald-300">Reply sent. You can continue this conversation in Messages.</p>}
    <Button pending={sending} disabled={!message.trim()} onClick={() => void send()}>Send reply</Button>
  </section>;
};
