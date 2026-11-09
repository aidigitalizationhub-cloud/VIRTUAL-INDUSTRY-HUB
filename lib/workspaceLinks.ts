export function disclosureWorkspacePath({ projectId, disclosureId, section }: { projectId?: string | null; disclosureId?: string | null; section?: 'requests' }) {
  const params = new URLSearchParams();
  if (disclosureId) params.set('disclosure', disclosureId);
  else if (projectId) params.set('project', projectId);
  if (section) params.set('section', section);
  return `/dashboard/disclosures${params.size ? `?${params}` : ''}`;
}

export function messagesWorkspacePath({ targetId, projectId, recipientId, disclosureId }: { targetId?: string | null; projectId?: string | null; recipientId?: string | null; disclosureId?: string | null } = {}) {
  const params = new URLSearchParams();
  if (targetId && targetId !== 'all') params.set('thread', targetId);
  if (projectId) params.set('project', projectId);
  if (recipientId) params.set('recipient', recipientId);
  if (disclosureId) params.set('disclosure', disclosureId);
  return `/dashboard/messages${params.size ? `?${params}` : ''}`;
}
