import type { Express } from 'express';
import { authenticateUser, getDbClientForRequest } from '../middleware/auth';
import { isAdminRole } from '../ip/ipAuthz';

export const registerAdminRoutes = (app: Express) => {
  app.patch('/api/admin/users/:userId/role', authenticateUser, async (req, res) => {
    if ((req as any).userRole !== 'Super Admin') return res.status(403).json({ error: 'Super Admin access required.' });
    const allowedRoles = new Set(['Student', 'Researcher', 'Investor', 'Industry/Partner', 'TTO/IP Admin', 'Super Admin']);
    const role = String(req.body?.role || '');
    if (!allowedRoles.has(role)) return res.status(422).json({ error: 'Invalid account type.' });
    if (String(req.params.userId) === String((req as any).user?.id) && role !== 'Super Admin') {
      return res.status(409).json({ error: 'The last administrative role cannot be removed from this session.' });
    }
    const db = getDbClientForRequest(req);
    const { data, error } = await db.from('profiles').update({ role }).eq('id', req.params.userId).select('id, name, email, role').single();
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ profile: data });
  });

  app.get('/api/admin/overview', authenticateUser, async (req, res) => {
      try {
        const db = getDbClientForRequest(req);
        const role = (req as any).userRole;
        const canViewOverview = role === 'Super Admin' || role === 'TTO/IP Admin';
        if (!db || !canViewOverview) return res.status(403).json({ error: 'Forbidden: overview access required.' });

        const [profilesResult, projectsResult, eoisResult] = await Promise.all([
          db.from('profiles').select(isAdminRole(role) ? 'id, name, email, role, department, company' : 'id, name, role, department, company'),
          db.from('projects').select('id, title, research_area, department, views, expressions_of_interest, created_at, status, visibility, disclosure_status'),
          db.from('eois').select('id'),
        ]);
        for (const result of [profilesResult, projectsResult, eoisResult]) {
          if (result.error) throw result.error;
        }
        return res.json({ overview: {
          profiles: isAdminRole(role) ? (profilesResult.data || []) : [],
          projects: projectsResult.data || [],
          eois: isAdminRole(role) ? (eoisResult.data || []) : [],
        }});
      } catch (error: any) {
        return res.status(500).json({ error: error?.message || 'Admin overview could not be loaded.' });
      }
    });

  app.get('/api/admin/project-removals', authenticateUser, async (req, res) => {
    try {
      if ((req as any).userRole !== 'Super Admin') return res.status(403).json({ error: 'Super Admin access required.' });
      const db = getDbClientForRequest(req);
      const { data: projects, error } = await db.from('projects').select('id, title, owner_id, removal_status, removal_requested_at, removal_requested_by, removal_reason, visibility, disclosure_status').eq('removal_status', 'requested').order('removal_requested_at', { ascending: true });
      if (error) throw error;
      const ownerIds = [...new Set((projects || []).map((project: any) => project.owner_id).filter(Boolean))];
      const { data: owners, error: ownerError } = ownerIds.length
        ? await db.from('profiles').select('id, name, email').in('id', ownerIds)
        : { data: [], error: null };
      if (ownerError) throw ownerError;
      const ownerMap = new Map((owners || []).map((owner: any) => [owner.id, owner]));
      return res.json({ removals: (projects || []).map((project: any) => ({ ...project, owner: ownerMap.get(project.owner_id) || null })) });
    } catch (error: any) {
      return res.status(500).json({ error: error?.message || 'Project removal queue could not be loaded.' });
    }
  });
};
