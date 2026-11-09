import type { IpDisclosureWorkspaceCase, IpStatus } from '../types/ip';

export type DisclosureFilter = 'all' | 'action' | 'draft' | 'review' | 'outcome';

const reviewStatuses: IpStatus[] = ['submitted', 'admin_review', 'ai_screening', 'tto_review', 'tto_completed', 'super_admin_review'];
const outcomeStatuses: IpStatus[] = ['accepted', 'published', 'restricted', 'confidential_hold', 'rejected'];

export const disclosureTitle = (item: IpDisclosureWorkspaceCase) => item.project?.title || `Disclosure ${item.disclosure.id.slice(0, 8)}`;
export const openDocumentRequests = (item: IpDisclosureWorkspaceCase) => (item.disclosure.requested_documents || []).filter(request => request.status === 'open');
export const disclosureNeedsAction = (item: IpDisclosureWorkspaceCase) => item.disclosure.status === 'researcher_action_required' || openDocumentRequests(item).length > 0;

export const matchesDisclosureFilter = (item: IpDisclosureWorkspaceCase, filter: DisclosureFilter) => {
  switch (filter) {
    case 'action': return disclosureNeedsAction(item);
    case 'draft': return item.disclosure.status === 'draft';
    case 'review': return reviewStatuses.includes(item.disclosure.status);
    case 'outcome': return outcomeStatuses.includes(item.disclosure.status);
    default: return true;
  }
};

export const disclosureTime = (value: string) => {
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
};

export const disclosureDate = (value: string) => disclosureTime(value)
  ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  : 'Date unavailable';

export const disclosureStatusTone = (status: IpStatus) => {
  if (status === 'researcher_action_required') return 'bg-amber-50 text-amber-800';
  if (status === 'published' || status === 'accepted') return 'bg-emerald-50 text-emerald-800';
  if (status === 'rejected') return 'bg-red-50 text-red-800';
  if (status === 'restricted' || status === 'confidential_hold') return 'bg-slate-100 text-slate-700';
  if (status === 'draft') return 'bg-slate-100 text-slate-600';
  return 'bg-blue-50 text-blue-800';
};

export const disclosureNextStep = (item: IpDisclosureWorkspaceCase): { title: string; description: string } => {
  if (openDocumentRequests(item).length) return { title: 'Provide the requested documents', description: 'Read the reviewer’s request below and upload the supporting evidence.' };
  const guidance: Record<IpStatus, { title: string; description: string }> = {
    draft: { title: 'Continue your draft', description: 'Complete your IP questions, choose a review route, and submit when ready.' },
    researcher_action_required: { title: 'Review the feedback and update your answers', description: 'Read the shared findings, revise your disclosure, and resubmit for review.' },
    submitted: { title: 'Awaiting the initial review', description: 'Your disclosure has been submitted. Any requests for your input will appear here.' },
    admin_review: { title: 'Administrative review in progress', description: 'The review team is checking your submission. No action is currently requested.' },
    ai_screening: { title: 'Advisory screening in progress', description: 'Your disclosure is being screened to support the human review process.' },
    tto_review: { title: 'With the TTO/IP Office', description: 'Your disclosure is undergoing specialist review. Shared feedback will appear below.' },
    tto_completed: { title: 'Specialist review completed', description: 'The TTO/IP Office has completed its review. Await the next administrative update.' },
    super_admin_review: { title: 'Awaiting the final decision', description: 'Your disclosure is in final review. No action is currently requested.' },
    accepted: { title: 'Accepted by Admin', description: 'Your submission has been accepted. Review the shared findings for any follow-up information.' },
    published: { title: 'Your disclosure is published', description: 'The approved public information is available on the research hub.' },
    restricted: { title: 'Access remains restricted', description: 'Review the recorded feedback for details about the internal-access decision.' },
    confidential_hold: { title: 'Your disclosure is on confidential hold', description: 'Review the shared feedback for the decision and any next steps.' },
    rejected: { title: 'A decision has been recorded', description: 'Read the shared review feedback for the outcome and contact the reviewer if you need clarification.' },
  };
  return guidance[item.disclosure.status] || { title: 'Review your disclosure', description: 'See the current status and shared feedback below.' };
};
