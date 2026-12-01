export type DashboardTab = 'overview' | 'matches' | 'messages' | 'profile';

export type AdminPage = 'overview' | 'users' | 'disclosures' | 'projects' | 'news' | 'audit' | 'decisions';

export type DashboardCapability =
  | 'useWorkspace'
  | 'administerPlatform'
  | 'reviewDisclosure'
  | 'reviewTto'
  | 'decidePublication';

export const isTtoRole = (role: unknown): boolean => role === 'TTO/IP Admin';

export const canCreateDisclosure = (role: unknown): boolean => role === 'Researcher';

export const isAdministrativeRole = (role: unknown): boolean =>
  role === 'Super Admin' || isTtoRole(role);

export const hasDashboardCapability = (role: unknown, capability: DashboardCapability): boolean => {
  if (typeof role !== 'string') return false;
  if (capability === 'useWorkspace') return ['Student', 'Researcher', 'Investor', 'Industry/Partner', 'TTO/IP Admin', 'Super Admin'].includes(role);
  if (capability === 'administerPlatform') return role === 'Super Admin';
  if (capability === 'reviewDisclosure' || capability === 'reviewTto') return isAdministrativeRole(role);
  return role === 'Super Admin';
};

export const dashboardLandingPath = (role: unknown): string => {
  if (isAdministrativeRole(role)) return '/dashboard/admin/overview';
  return '/dashboard/overview';
};

export const isDashboardPathAllowed = (role: unknown, pathname: string): boolean => {
  if (pathname === '/dashboard') return true;
  if (pathname.startsWith('/dashboard/admin/')) {
    const adminPage = pathname.slice('/dashboard/admin/'.length).split('/')[0];
    const allowedAdminPages = ['overview', 'users', 'disclosures', 'projects', 'news', 'audit', 'decisions'];
    if (role === 'Super Admin') return allowedAdminPages.includes(adminPage);
    return role === 'TTO/IP Admin' && ['overview', 'disclosures'].includes(adminPage);
  }
  if (pathname.startsWith('/dashboard/tto/') || pathname.startsWith('/dashboard/access-requests')) {
    return role === 'Super Admin';
  }
  if (pathname === '/dashboard/profile' && isAdministrativeRole(role)) return false;
  const sharedPages = ['/dashboard/overview', '/dashboard/matches', '/dashboard/messages', '/dashboard/disclosures'];
  if (pathname === '/dashboard/profile') return hasDashboardCapability(role, 'useWorkspace') && !isAdministrativeRole(role);
  return sharedPages.includes(pathname)
    || /^\/dashboard\/disclosures\/[^/]+\/questions$/.test(pathname);
};

export const legacyDashboardTabPath = (tab: string | null, role: unknown): string => {
  const paths: Record<string, string> = {
    overview: dashboardLandingPath(role),
    matches: '/dashboard/matches',
    messages: '/dashboard/messages',
    profile: '/dashboard/profile',
    disclosures: canCreateDisclosure(role) ? '/dashboard/disclosures' : isAdministrativeRole(role) ? '/dashboard/admin/disclosures' : dashboardLandingPath(role),
    'admin-disclosures': '/dashboard/admin/disclosures',
    'tto-queue': '/dashboard/tto/disclosures',
    'tto-review': '/dashboard/tto/disclosures',
    'publication-decisions': '/dashboard/admin/decisions',
    'access-requests': '/dashboard/access-requests',
  };
  return tab && paths[tab] ? paths[tab] : dashboardLandingPath(role);
};

export interface DashboardNavItem {
  id: 'overview' | 'users' | 'projects' | 'disclosures' | 'matches' | 'messages' | 'profile' | 'decisions' | 'news' | 'audit' | 'tto' | 'access';
  labelKey: string;
  path: string;
}

/** One destination list for the desktop sidebar and mobile navigation. */
export const dashboardNavigationItems = (role: unknown): DashboardNavItem[] => {
  const overview: DashboardNavItem = { id: 'overview', labelKey: 'dashboard.overview', path: dashboardLandingPath(role) };
  if (isTtoRole(role)) return [overview, { id: 'disclosures', labelKey: 'dashboard.ttoIpOffice', path: '/dashboard/admin/disclosures' }];
  if (role === 'Super Admin') return [
    overview,
    { id: 'users', labelKey: 'dashboard.users', path: '/dashboard/admin/users' },
    { id: 'projects', labelKey: 'dashboard.projectScreener', path: '/dashboard/admin/projects' },
    { id: 'disclosures', labelKey: 'dashboard.disclosures', path: '/dashboard/admin/disclosures' },
    { id: 'decisions', labelKey: 'dashboard.publicationDecisions', path: '/dashboard/admin/decisions' },
    { id: 'news', labelKey: 'dashboard.newsCurator', path: '/dashboard/admin/news' },
    { id: 'audit', labelKey: 'dashboard.governanceAudit', path: '/dashboard/admin/audit' },
    { id: 'tto', labelKey: 'dashboard.ttoIpOffice', path: '/dashboard/tto/disclosures' },
    { id: 'access', labelKey: 'dashboard.accessRequests', path: '/dashboard/access-requests' },
  ];
  if (!hasDashboardCapability(role, 'useWorkspace')) return [];
  return [overview,
    ...(canCreateDisclosure(role) ? [{ id: 'disclosures' as const, labelKey: 'dashboard.disclosures', path: '/dashboard/disclosures' }] : []),
    { id: 'matches', labelKey: 'dashboard.matches', path: '/dashboard/matches' },
    { id: 'messages', labelKey: 'dashboard.messages', path: '/dashboard/messages' },
    { id: 'profile', labelKey: 'dashboard.profile', path: '/dashboard/profile' },
  ];
};

export const isDashboardNavActive = (pathname: string, destination: string) => pathname === destination || pathname.startsWith(`${destination}/`);

export const dashboardPageTitle = (pathname: string): string => {
  if (/^\/dashboard\/disclosures\/[^/]+\/questions$/.test(pathname)) return 'Disclosure questions';
  const titles: Record<string, string> = {
    overview: 'Dashboard overview', matches: 'Matches', messages: 'Messages', profile: 'Profile', disclosures: 'Project disclosures',
    'admin/overview': 'Administrative overview', 'admin/users': 'User management', 'admin/projects': 'Project screening',
    'admin/disclosures': 'Disclosure review', 'admin/decisions': 'Publication decisions', 'admin/news': 'News curation', 'admin/audit': 'Governance audit',
    'tto/disclosures': 'TTO/IP review', 'access-requests': 'Access requests',
  };
  const parts = pathname.replace(/^\/dashboard\/?/, '').split('/');
  return titles[parts.slice(0, 2).join('/')] || titles[parts[0]] || 'Workspace';
};
