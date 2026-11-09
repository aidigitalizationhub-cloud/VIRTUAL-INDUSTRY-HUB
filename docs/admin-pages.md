# Admin Pages

## Route Map

All administrative pages are rendered inside the protected `/dashboard/*` workspace. TTO/IP Admins have limited access to the overview and disclosure detail/review pages. Super Admins may use every administrative route:

| Route | Purpose | UI source |
| --- | --- | --- |
| `/dashboard/admin/overview` | Platform metrics and engagement summary | `AdminMetricsSection` via `AdminDashboard` |
| `/dashboard/admin/users` | User directory, role management, and exports | `AdminUsersSection` via `AdminDashboard` |
| `/dashboard/admin/projects` | Project screening, filtering, moderation, and withdrawal | `AdminProjectsSection` via `AdminDashboard` |
| `/dashboard/admin/disclosures` | Administrative disclosure review and evidence workflow | `ResearcherDisclosureWorkspace` admin mode |
| `/dashboard/admin/decisions` | Final human publication decisions | `PublicationDecision` |
| `/dashboard/admin/news` | News creation, source verification, AI scouting, and publishing | `AdminNewsSection` via `AdminDashboard` |
| `/dashboard/admin/audit` | Message, encryption, and offboarding audit views | `AdminAuditSection` via `AdminDashboard` |

The admin sidebar links to every route above. Disclosure detail routes under `/dashboard/admin/disclosures/:id` are also allowed and are handled by the disclosure workspace.

## Access Rules

- Unauthenticated users are redirected to the public landing page.
- TTO/IP Admin users are redirected to `/dashboard/admin/overview` and may open disclosure detail/review pages only.
- Super Admin users are redirected from `/dashboard` to `/dashboard/admin/overview` and may access all administrative routes.
- Unknown admin route segments are rejected by the client route guard and redirected to the admin landing page.
- Server-side authorization is the security boundary. TTO/IP Admin operations are limited to review actions; Super Admin operations include final decisions, user management, and deletion.

## Verification Checklist

- Open every route directly and through the admin sidebar.
- Confirm the active sidebar item follows the URL after refresh.
- Confirm `/dashboard/admin/decisions` displays cases in `super_admin_review` and records a required written decision reason.
- Confirm non-admin users cannot access admin routes or admin APIs.
- Confirm empty, loading, error, and mobile states for each page.

## Known Follow-Up

- The retired AI Decision Ledger markup and unused `DisclosureAdminReview` component have been removed. The live Decisions route remains `PublicationDecision`.
- Manual browser verification still requires test accounts for each role and a deployed environment with the required database migrations.
- Existing legacy plaintext messages remain visible as legacy records; the audit page now reports this accurately instead of claiming universal encryption.

## Admin Dashboard Structure

`components/AdminDashboard.tsx` owns admin mutations, filters, and tab orchestration. Shared registry loading is provided by `components/admin/useAdminData.ts`. The rendered workspaces are split into focused components under `components/admin/`:

- `AdminMetricsSection.tsx`
- `AdminUsersSection.tsx`
- `AdminProjectsSection.tsx`
- `AdminNewsSection.tsx`
- `AdminAuditSection.tsx`
- `AdminReportModal.tsx`

Disclosure review is intentionally not part of the shell; `/dashboard/admin/disclosures` uses the dedicated disclosure workspace. The remaining follow-up is moving domain state and handlers into hooks if the parent grows again.

`useAdminData` preserves the existing overview-only and full-registry loading paths and exposes the refresh callback used by news synchronization and the admin header.
