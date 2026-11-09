import { describe, expect, it } from 'vitest';
import { canPermanentlyDeleteProject, canRequestProjectRemoval, removalRequestPatch } from './projectRemoval';

describe('project removal API policy', () => {
  it('allows only the active project owner to request removal', () => {
    expect(canRequestProjectRemoval('owner', 'owner', 'active')).toBe(true);
    expect(canRequestProjectRemoval('owner', 'other', 'active')).toBe(false);
    expect(canRequestProjectRemoval('owner', 'owner', 'requested')).toBe(false);
  });

  it('allows only Super Admin to permanently delete', () => {
    expect(canPermanentlyDeleteProject('Super Admin')).toBe(true);
    expect(canPermanentlyDeleteProject('TTO/IP Admin')).toBe(false);
    expect(canPermanentlyDeleteProject('Admin')).toBe(false);
    expect(canPermanentlyDeleteProject('Researcher')).toBe(false);
  });

  it('hides a project as part of the removal request patch', () => {
    const patch = removalRequestPatch('owner', 'No longer active');
    expect(patch).toMatchObject({ removal_status: 'requested', removal_requested_by: 'owner', removal_reason: 'No longer active', visibility: 'Internal' });
    expect(new Date(patch.removal_requested_at).toString()).not.toBe('Invalid Date');
  });
});
