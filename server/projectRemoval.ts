export const canRequestProjectRemoval = (ownerId: unknown, actorId: unknown, status: unknown): boolean =>
  String(ownerId || '') === String(actorId || '') && status === 'active';

export const canPermanentlyDeleteProject = (role: unknown): boolean => role === 'Super Admin';

export const removalRequestPatch = (actorId: string, reason?: string) => ({
  removal_status: 'requested',
  removal_requested_at: new Date().toISOString(),
  removal_requested_by: actorId,
  removal_reason: String(reason || '').trim() || null,
  visibility: 'Internal',
});
