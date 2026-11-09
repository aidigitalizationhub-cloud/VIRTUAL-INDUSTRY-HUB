import React, { useState } from 'react';
import { IpDisclosureService } from '../../services/ipDisclosureService';
import { useToast } from '../../contexts/ToastContext';

type RequestType = 'supporting_document' | 'technical_brief' | 'revised_technical_brief';

export const DocumentRequestControls: React.FC<{ disclosureId: string; onRequested?: () => void }> = ({ disclosureId, onRequested }) => {
  const { showToast } = useToast();
  const [requestType, setRequestType] = useState<RequestType>('technical_brief');
  const [message, setMessage] = useState('Please upload the requested document for administrative review.');
  const [saving, setSaving] = useState(false);

  const request = async () => {
    if (!message.trim()) return;
    setSaving(true);
    try {
      await IpDisclosureService.requestDocument(disclosureId, requestType, message.trim());
      showToast('Document request sent to the researcher.', 'success');
      onRequested?.();
    } catch (error: any) {
      showToast(error?.message || 'Document request failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500">Request researcher document</h5>
      <select value={requestType} onChange={(event) => setRequestType(event.target.value as RequestType)} className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs font-semibold text-slate-700">
        <option value="technical_brief">Technical brief</option>
        <option value="revised_technical_brief">Revised technical brief</option>
        <option value="supporting_document">Supporting document</option>
      </select>
      <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={3} className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-xs leading-5 text-slate-700" placeholder="Explain what the researcher should provide..." />
      <button disabled={saving || !message.trim()} onClick={() => void request()} className="mt-3 rounded-xl bg-ug-navy px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Sending request...' : 'Send project-linked request'}</button>
    </section>
  );
};
