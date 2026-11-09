import { useState, type ReactNode } from 'react';
import { ChevronDown, ExternalLink, FileText, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { IpDisclosureWorkspaceCase, IpFinding } from '../../types/ip';
import { IpDisclosureService } from '../../services/ipDisclosureService';
import { IP_QUESTIONS, formatIpAnswer } from '../../lib/ipSchemas';
import { disclosureDate, disclosureNextStep, disclosureTime, openDocumentRequests } from '../../lib/disclosurePresentation';
import { safeExternalUrl } from '../../lib/urlSafety';
import { shortenUrl } from '../../lib/urlDisplay';
import { DisclosureFiles } from './DisclosureFiles';
import { DisclosureReply } from './DisclosureReply';
import { messagesWorkspacePath } from '../../lib/workspaceLinks';

function DetailSection({ title, count, open = false, children }: { title: string; count?: number; open?: boolean; children: ReactNode }) {
  return <details open={open} className="group min-w-0 rounded-xl border border-slate-200 bg-white">
    <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-ug-navy focus-visible:outline-2 focus-visible:outline-ug-teal [&::-webkit-details-marker]:hidden">
      <span className="min-w-0 flex-1">{title}</span>{count !== undefined && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{count}</span>}
      <ChevronDown size={18} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
    </summary>
    <div tabIndex={0} role="region" aria-label={title} className="max-h-[32rem] overflow-y-auto border-t border-slate-100 p-4">{children}</div>
  </details>;
}

const severityTone: Record<IpFinding['severity'], string> = {
  info: 'bg-slate-100 text-slate-700', low: 'bg-blue-50 text-blue-800', medium: 'bg-amber-50 text-amber-800', high: 'bg-orange-50 text-orange-800', critical: 'bg-red-50 text-red-800',
};

function FindingList({ findings }: { findings: IpFinding[] }) {
  return findings.length ? <ul className="divide-y divide-slate-100">{findings.map(finding => <li key={finding.id} className="py-3 first:pt-0 last:pb-0">
    <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${severityTone[finding.severity]}`}>{finding.severity}</span><span className="text-xs text-slate-500">{finding.author_role} · {disclosureDate(finding.created_at)}</span></div>
    <h4 className="mt-2 text-sm font-semibold text-ug-navy">{finding.title}</h4><p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{finding.body.split(/(https?:\/\/[^\s]+)/g).map((part, i) => {
      const url = /^https?:\/\//i.test(part) ? safeExternalUrl(part.replace(/[),.;]+$/, '')) : '';
      return url ? <a key={i} href={url} target="_blank" rel="noreferrer" className="font-medium text-ug-teal underline">{shortenUrl(url)}</a> : part;
    })}</p>
  </li>)}</ul> : <p className="text-sm text-slate-500">No findings have been shared yet.</p>;
}

export function DisclosureCaseDetail({ item, onUpdated }: { item: IpDisclosureWorkspaceCase; onUpdated: () => void }) {
  const { disclosure, project, findings, files, links, events } = item;
  const requests = openDocumentRequests(item);
  const next = disclosureNextStep(item);
  const humanFindings = findings.filter(finding => finding.source_type !== 'ai');
  const aiFindings = findings.filter(finding => finding.source_type === 'ai');
  const recipient = requests[0]?.requested_by || [...humanFindings].sort((a, b) => disclosureTime(b.created_at) - disclosureTime(a.created_at))[0]?.author_id;
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [fileError, setFileError] = useState('');
  const canEdit = disclosure.status === 'draft' || disclosure.status === 'researcher_action_required';
  const technicalUrl = safeExternalUrl(project?.technical_details_url);

  const openFile = async (id: string) => {
    if (openingId) return;
    setOpeningId(id); setFileError('');
    const tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    try {
      const url = safeExternalUrl(await IpDisclosureService.signedFileUrl(id));
      if (!url) throw new Error('A valid download link is not available. Please try again.');
      if (tab) tab.location.href = url;
      else { setFileError('Your browser blocked the file window. Allow pop-ups and try again.'); }
    } catch (error: any) { tab?.close(); setFileError(error?.message || 'The file could not be opened. Please try again.'); }
    finally { setOpeningId(null); }
  };

  return <div className="space-y-4 border-t border-slate-200 bg-slate-50 p-3 sm:p-5">
    <section aria-label="Next step" className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your next step</p><h3 className="mt-1 text-base font-semibold text-ug-navy">{next.title}</h3><p className="mt-1 text-sm leading-relaxed text-slate-600">{next.description}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {requests.length > 0 && <a href={`#document-requests-${disclosure.id}`} onClick={event => { event.preventDefault(); const target = document.getElementById(`document-requests-${disclosure.id}`); target?.scrollIntoView({ block: 'start' }); target?.focus({ preventScroll: true }); }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-ug-navy px-4 py-2 text-sm font-semibold text-white hover:bg-ug-teal">View document requests</a>}
        {canEdit && <Link to={`/dashboard/disclosures/${encodeURIComponent(disclosure.id)}/questions`} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-ug-navy px-4 py-2 text-sm font-semibold text-white hover:bg-ug-teal">{disclosure.status === 'draft' ? 'Continue draft' : 'Update answers and resubmit'}</Link>}
        <Link to={messagesWorkspacePath({ projectId: disclosure.project_id, recipientId: recipient, disclosureId: disclosure.id })} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">Open Messages</Link>
      </div>
    </section>

    {requests.length > 0 && <section id={`document-requests-${disclosure.id}`} tabIndex={-1} aria-label="Requested documents" className="scroll-mt-4 space-y-3">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4"><h3 className="text-sm font-semibold text-amber-900">Requested documents ({requests.length})</h3><ul className="mt-2 space-y-3">{requests.map(request => <li key={request.id}><p className="whitespace-pre-wrap text-sm leading-relaxed text-amber-900">{request.message}</p><p className="mt-1 text-xs text-amber-800">{request.request_type.replaceAll('_', ' ')} · {disclosureDate(request.created_at)}</p></li>)}</ul></div>
      <DisclosureFiles disclosureId={disclosure.id} enabled requestLabel="Upload the evidence requested above." onUploaded={onUpdated} />
    </section>}

    <DetailSection title="Reviewer feedback" count={humanFindings.length} open={disclosure.status === 'researcher_action_required'}><FindingList findings={humanFindings} /></DetailSection>
    {recipient && <DisclosureReply disclosureId={disclosure.id} projectId={disclosure.project_id} recipientId={recipient} />}

    <DetailSection title="Project summary"><p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{project?.description || 'No project summary provided.'}</p><p className="mt-3 text-xs leading-relaxed text-slate-500">{[project?.department, project?.research_area, project?.trl ? `TRL ${project.trl}` : null].filter(Boolean).join(' · ') || 'Project details not provided.'}</p>{technicalUrl && <a href={technicalUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ug-teal">Open technical brief <ExternalLink size={16} aria-hidden="true" /></a>}</DetailSection>
    <DetailSection title="IP questions and answers" count={Object.keys(disclosure.answers || {}).length}>
      <dl className="grid gap-x-6 gap-y-4 lg:grid-cols-2">{Object.entries(disclosure.answers || {}).map(([key, value]) => <div key={key} className="min-w-0"><dt className="text-sm text-slate-500">{IP_QUESTIONS.find(question => question.key === key)?.label || key.replaceAll('_', ' ')}</dt><dd className="mt-1 whitespace-pre-wrap text-sm font-medium leading-relaxed text-ug-navy">{formatIpAnswer(value) || 'Not answered'}</dd></div>)}</dl>
      {!Object.keys(disclosure.answers || {}).length && <p className="text-sm text-slate-500">No answers saved yet.</p>}
    </DetailSection>
    <DetailSection title="Evidence files and links" count={files.length + links.length}>
      {fileError && <p role="alert" className="mb-3 text-sm text-red-700">{fileError}</p>}
      {files.length ? <ul className="divide-y divide-slate-100">{files.map(file => <li key={file.id} className="flex flex-wrap items-center gap-x-3 py-2">
        <button type="button" onClick={() => void openFile(file.id)} disabled={file.scan_status !== 'clean' || openingId !== null} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm font-medium text-ug-navy disabled:cursor-not-allowed disabled:opacity-60">{openingId === file.id ? <Loader2 size={18} className="shrink-0 animate-spin" aria-hidden="true" /> : <FileText size={18} className="shrink-0" aria-hidden="true" />}<span className="break-words">{file.original_name}</span></button>
        <span className="text-xs text-slate-500">{file.scan_status === 'clean' ? 'Ready to open' : file.scan_status === 'pending' ? 'Awaiting file approval' : 'File rejected'}</span>
      </li>)}</ul> : <p className="text-sm text-slate-500">No evidence files attached.</p>}
      <h4 className="mt-4 text-sm font-semibold text-ug-navy">Evidence links</h4>{links.length ? <ul className="mt-2">{links.map(link => {
        const url = safeExternalUrl(link.url);
        return <li key={link.id}>{url ? <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm text-ug-teal underline">{link.title || shortenUrl(url)}<ExternalLink size={14} className="shrink-0" aria-hidden="true" /></a> : <span className="text-sm text-slate-500">{link.title || 'Unavailable link'}</span>}</li>;
      })}</ul> : <p className="mt-1 text-sm text-slate-500">No external links added.</p>}
    </DetailSection>
    <DetailSection title="AI advisory findings" count={aiFindings.length}><p className="mb-3 text-xs leading-relaxed text-slate-500">Advisory only. Human reviewers make clearance and publication decisions.</p><FindingList findings={aiFindings} /></DetailSection>
    <DetailSection title="Review history" count={events.length}>
      {events.length ? <ol className="space-y-4">{[...events].sort((a, b) => disclosureTime(b.created_at) - disclosureTime(a.created_at)).map(event => <li key={event.id} className="border-l-2 border-slate-200 pl-3"><p className="text-sm font-medium capitalize text-ug-navy">{event.action.replaceAll('_', ' ')}</p><time dateTime={event.created_at} className="mt-1 block text-xs text-slate-500">{disclosureDate(event.created_at)}{event.actor_role ? ` · ${event.actor_role}` : ''}</time></li>)}</ol> : <p className="text-sm text-slate-500">No review history recorded yet.</p>}
    </DetailSection>
  </div>;
}
