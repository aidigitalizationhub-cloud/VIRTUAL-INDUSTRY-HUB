import { describe, expect, it } from 'vitest';
import { dashboardLandingPath, dashboardNavigationItems, dashboardPageTitle, hasDashboardCapability, isAdministrativeRole, isDashboardNavActive, isDashboardPathAllowed, legacyDashboardTabPath } from './dashboardRouting';

describe('dashboard routing and capabilities', () => {
  it('routes each role to its workspace', () => {
    expect(dashboardLandingPath('Researcher')).toBe('/dashboard/overview');
    expect(dashboardLandingPath('Student')).toBe('/dashboard/overview');
    expect(dashboardLandingPath('Investor')).toBe('/dashboard/overview');
    expect(dashboardLandingPath('Industry/Partner')).toBe('/dashboard/overview');
    expect(dashboardLandingPath('Super Admin')).toBe('/dashboard/admin/overview');
    expect(dashboardLandingPath('TTO/IP Admin')).toBe('/dashboard/admin/overview');
  });

  it('normalizes legacy query tabs', () => {
    expect(legacyDashboardTabPath('messages', 'Researcher')).toBe('/dashboard/messages');
     expect(legacyDashboardTabPath('publication-decisions', 'Super Admin')).toBe('/dashboard/admin/decisions');
    expect(legacyDashboardTabPath('unknown', 'Super Admin')).toBe('/dashboard/admin/overview');
    expect(legacyDashboardTabPath('disclosures', 'Researcher')).toBe('/dashboard/disclosures');
    expect(legacyDashboardTabPath('disclosures', 'TTO/IP Admin')).toBe('/dashboard/admin/disclosures');
  });

  it('uses allowed canonical destinations for both dashboard navigation layouts', () => {
    for (const role of ['Researcher', 'Student', 'Industry/Partner', 'Investor', 'TTO/IP Admin', 'Super Admin']) {
      const items = dashboardNavigationItems(role);
      expect(items[0].path).toBe(dashboardLandingPath(role));
      expect(new Set(items.map(item => item.path)).size).toBe(items.length);
      for (const item of items) expect(isDashboardPathAllowed(role, item.path)).toBe(true);
    }
  });

  it('keeps account profile pages out of administrative workspaces', () => {
    for (const role of ['TTO/IP Admin', 'Super Admin']) {
      expect(dashboardNavigationItems(role).some(item => item.id === 'profile')).toBe(false);
      expect(isDashboardPathAllowed(role, '/dashboard/profile')).toBe(false);
    }
    expect(isDashboardPathAllowed('Researcher', '/dashboard/profile')).toBe(true);
  });

  it('marks only the relevant destination active on nested pages', () => {
    for (const [role, pathname] of [['Researcher', '/dashboard/disclosures/case-1/questions'], ['TTO/IP Admin', '/dashboard/admin/disclosures/case-1'], ['Super Admin', '/dashboard/admin/decisions']]) {
      expect(dashboardNavigationItems(role).filter(item => isDashboardNavActive(pathname, item.path))).toHaveLength(1);
    }
    expect(isDashboardNavActive('/dashboard/disclosures-extra', '/dashboard/disclosures')).toBe(false);
    expect(isDashboardPathAllowed('Researcher', '/dashboard/unknown')).toBe(false);
    expect(dashboardPageTitle('/dashboard/disclosures/case-1/questions')).toBe('Disclosure questions');
    expect(dashboardPageTitle('/dashboard/messages')).toBe('Messages');
  });

  it('keeps TTO/IP and Super Admin capabilities separate', () => {
    expect(hasDashboardCapability('Researcher', 'reviewDisclosure')).toBe(false);
    expect(hasDashboardCapability('TTO/IP Admin', 'reviewTto')).toBe(true);
    expect(hasDashboardCapability('TTO/IP Admin', 'decidePublication')).toBe(false);
    expect(hasDashboardCapability('Super Admin', 'reviewTto')).toBe(true);
    expect(hasDashboardCapability('Super Admin', 'decidePublication')).toBe(true);
  });

  it('grants no capability to missing or unsupported roles', () => {
    expect(hasDashboardCapability(undefined, 'useWorkspace')).toBe(false);
    expect(hasDashboardCapability('Guest', 'useWorkspace')).toBe(false);
  });

  it('allows standard user roles into the shared workspace without admin capabilities', () => {
    for (const role of ['Student', 'Investor', 'Industry/Partner']) {
      expect(hasDashboardCapability(role, 'useWorkspace')).toBe(true);
      expect(hasDashboardCapability(role, 'administerPlatform')).toBe(false);
      expect(isDashboardPathAllowed(role, '/dashboard/overview')).toBe(true);
      expect(isDashboardPathAllowed(role, '/dashboard/admin/overview')).toBe(false);
    }
  });

  it('recognizes administrative roles for onboarding and workspace access', () => {
    expect(isAdministrativeRole('Super Admin')).toBe(true);
    expect(isAdministrativeRole('TTO/IP Admin')).toBe(true);
    expect(isAdministrativeRole('Researcher')).toBe(false);
  });

  it('allows TTO/IP detail pages under the limited admin workspace', () => {
    expect(isDashboardPathAllowed('TTO/IP Admin', '/dashboard/admin/disclosures/case-123')).toBe(true);
    expect(isDashboardPathAllowed('TTO/IP Admin', '/dashboard/admin/users')).toBe(false);
  });

  it('allows known admin pages and rejects unknown admin paths', () => {
    expect(isDashboardPathAllowed('Super Admin', '/dashboard/admin/decisions')).toBe(true);
    expect(isDashboardPathAllowed('Super Admin', '/dashboard/admin/disclosures/case-123')).toBe(true);
    expect(isDashboardPathAllowed('Super Admin', '/dashboard/admin/unknown')).toBe(false);
    expect(isDashboardPathAllowed('Researcher', '/dashboard/admin/decisions')).toBe(false);
  });
});
