// Centralised IP role checks. Legacy role names are migration-only and have no
// permissions after the role migration is applied.

export const isTtoIpAdminRole = (role: unknown): boolean => role === 'TTO/IP Admin';
export const isSuperAdminRole = (role: unknown): boolean => role === 'Super Admin';
export const isAdminRole = isSuperAdminRole;

export const canViewDisclosure = (params: {
  disclosureResearcherId: string;
  viewerId: string;
  viewerRole: unknown;
  disclosureStatus?: string;
}): boolean => {
  if (params.viewerId === params.disclosureResearcherId) return true;
  if (isSuperAdminRole(params.viewerRole)) return true;
  if (isTtoIpAdminRole(params.viewerRole)) return params.disclosureStatus === undefined || ['tto_review', 'tto_completed', 'super_admin_review'].includes(params.disclosureStatus);
  return false;
};

export const canAdminReview = (role: unknown): boolean => isAdminRole(role);

export const canTtoReview = (role: unknown): boolean => isTtoIpAdminRole(role) || isSuperAdminRole(role);

export const canDecidePublication = (role: unknown): boolean => isSuperAdminRole(role);
