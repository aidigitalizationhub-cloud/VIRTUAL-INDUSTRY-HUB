# Approved Fixes Implementation

This document is the implementation specification for the approved authentication, role, disclosure, document-request, messaging, project-management, and removal changes.

It is written for the current application architecture: React/Vite frontend, Express server, Better Auth, Supabase PostgreSQL, Supabase Storage, and the existing IP disclosure workflow.

## 1. Approved Decisions

### Public account types

The public signup flow may create only these account types:

- `Student`
- `Researcher`
- `Investor`
- `Industry/Partner`

The user selects an account type during signup. The selected type is retained after verification and cannot be changed by the user.

The public signup flow must never expose or accept:

- `Admin`
- `TTO/IP Admin`
- `Super Admin`

### Privileged roles

`Admin` is retired. All existing `Admin` profiles are migrated to `Super Admin`.

#### TTO/IP Admin

TTO/IP Admins may:

- Access `/dashboard/admin/overview`.
- Access disclosure detail and review pages linked from the overview.
- Start administrative review.
- Run or inspect AI screening.
- Request researcher updates.
- Request supporting documents.
- Request a technical brief or revised technical brief.
- Add TTO/IP findings and supporting links.
- Share findings with the researcher.
- Send a disclosure to Super Admin review.
- Communicate with the researcher through project-linked messages.

TTO/IP Admins may not:

- Access user management.
- Access Super Admin-only dashboard pages.
- Publish a project.
- Restrict a project.
- Reject a final disclosure.
- Place a disclosure on confidential hold.
- Change account types or privileged roles.

#### Super Admin

Super Admins may perform every TTO/IP Admin action and additionally:

- Access all administrative dashboard pages.
- Make final publication decisions.
- Restrict a project or disclosure.
- Reject a project or disclosure.
- Place a record on confidential hold.
- Manage account types and privileged roles.
- Promote users to TTO/IP Admin.
- Promote users to Super Admin.
- Correct a user account type after an administrative request.
- Approve and execute final project deletion.

Only a Super Admin may create or promote another Super Admin.

### Email authentication

Email/password authentication remains enabled. Google sign-in remains available, but it must use the same verified-account and profile rules.

Email verification is mandatory. An unverified account cannot sign in to the application or access protected functionality.

### Researcher disclosure behavior

The IP questionnaire supports a sole researcher. A sole researcher uses their own name and may continue without adding another contributor.

### Technical brief behavior

The existing technical brief field and upload box remain in the system. The upload control is visible but disabled until a TTO/IP Admin or Super Admin requests a technical brief or revised brief.

The server, not only the UI, enforces this request requirement.

### Project detail actions

The public project detail page does not display `Manage Disclosure` or `Withdraw Record`.

Manage and Withdraw remain available in the researcher dashboard, subject to workflow state and server authorization.

### Removal behavior

Researchers request removal; they do not permanently delete records.

When a researcher requests removal:

1. The project is removed from the public domain immediately.
2. Public listing and project detail access are disabled.
3. Public image access and signed project URLs are revoked.
4. The researcher is told that complete deletion may take up to 14 days.
5. A Super Admin reviews the removal request.
6. When the Super Admin clicks `Final Delete`, deletion happens immediately.

The 14-day period is a maximum processing period, not a mandatory waiting period.

## 2. Current Code Areas

The implementation must update these existing areas.

### Authentication and profiles

- `lib/auth.ts`
- `lib/auth-client.ts`
- `components/AuthModal.tsx`
- `server/middleware/auth.ts`
- `server/routes/profiles.ts`
- `types/domain.ts`

### Role and dashboard authorization

- `lib/dashboardRouting.ts`
- `server/ip/ipAuthz.ts`
- `server/routes/admin.ts`
- `server/routes/ip.ts`
- `server/routes/news.ts`
- `server/routes/projects.ts`
- `server/routes/storage.ts`
- `components/AdminDashboard.tsx`
- `components/admin/AdminUsersSection.tsx`
- `pages/AdminLogin.tsx`
- `pages/Dashboards.tsx`
- `services/storageService.ts`

### IP disclosure workflow

- `lib/ipSchemas.ts`
- `lib/ipWorkflow.ts`
- `components/disclosure/DisclosureQuestions.tsx`
- `components/disclosure/ProjectDisclosureWizard.tsx`
- `components/disclosure/ResearcherDisclosureWorkspace.tsx`
- `components/disclosure/DisclosureFiles.tsx`
- `components/tto/TtoReviewPanel.tsx`
- `components/superadmin/PublicationDecision.tsx`
- `services/ipDisclosureService.ts`

### Projects and document uploads

- `pages/ProjectDetail.tsx`
- `pages/dashboard/ResearcherOverviewPage.tsx`
- `components/dashboard/ProjectFormModal.tsx`
- `server/routes/projects.ts`
- `server/routes/storage.ts`
- `services/storageService.ts`

### Messages and notifications

- `server/routes/eois.ts`
- `server/routes/ip.ts`
- `pages/dashboard/MessagesPage.tsx`
- `components/dashboard/MessagesPage.tsx`
- `components/NotificationCenter.tsx`

## 3. Role Model Implementation

### Canonical role constants

Create one canonical role definition used by frontend and server code. Do not continue to maintain separate string lists in multiple files.

The canonical values are:

```ts
export const Roles = {
  Student: 'Student',
  Researcher: 'Researcher',
  Investor: 'Investor',
  IndustryPartner: 'Industry/Partner',
  TtoIpAdmin: 'TTO/IP Admin',
  SuperAdmin: 'Super Admin',
} as const;
```

The old `Admin`, `TTO`, `TTO/IP`, and `IP Office` values must not be accepted for new assignments. Existing `TTO`, `TTO/IP`, and `IP Office` profiles are migrated to `TTO/IP Admin`, preserving their profile data and disclosure history.

### Authorization helpers

Replace role checks with centralized helpers:

```ts
isPublicAccountRole(role)
isTtoIpAdmin(role)
isSuperAdmin(role)
isAdministrativeRole(role)
canReviewDisclosure(role)
canRequestDocuments(role)
canAddFindings(role)
canDecidePublication(role)
canManageRoles(role)
canDeleteProject(role)
```

Required results:

| Capability | TTO/IP Admin | Super Admin |
|---|---:|---:|
| Review disclosure | Yes | Yes |
| Request documents | Yes | Yes |
| Request technical brief | Yes | Yes |
| Add findings | Yes | Yes |
| Send to Super Admin | Yes | Yes |
| Final publication decision | No | Yes |
| Restrict or reject final record | No | Yes |
| Confidential hold | No | Yes |
| Manage users and roles | No | Yes |
| Final delete | No | Yes |

### Role migration

Before deployment, take a database backup and run a preflight query:

```sql
SELECT role, count(*)
FROM public.profiles
GROUP BY role
ORDER BY role;
```

Migrate existing generic admins:

```sql
UPDATE public.profiles
SET role = 'Super Admin'
WHERE role = 'Admin';

UPDATE public.profiles
SET role = 'TTO/IP Admin'
WHERE role IN ('TTO', 'TTO/IP', 'IP Office');
```

Verify the result:

```sql
SELECT count(*) AS remaining_generic_admins
FROM public.profiles
WHERE role = 'Admin';
```

The result must be zero before the old role is removed from constraints and application code.

### Role assignment endpoint

Replace direct client-side profile role updates with a protected server endpoint:

```text
PATCH /api/admin/users/:userId/role
```

The endpoint must:

1. Authenticate the caller.
2. Require `Super Admin`.
3. Validate the target role.
4. Prevent public users from assigning privileged roles.
5. Prevent TTO/IP Admins from modifying roles.
6. Protect the last remaining Super Admin.
7. Write an audit record.
8. Update the profile through the server/service database client.

The old `StorageService.adminUpdateProfileRole` direct Supabase update must be replaced by an API call.

## 4. Immutable Account Types

### Signup rules

The signup request must contain a valid public account type. Missing or invalid account types must return a validation error. Do not silently default to Researcher or Student.

The server must ignore any public request containing:

- `Admin`
- `TTO/IP Admin`
- `Super Admin`

### Profile update rules

The normal profile update endpoint may update profile information such as name, title, biography, department, company, and avatar. It must not update `profiles.role`.

If a normal user submits a role field, the endpoint must either reject the request or remove the field before persistence. Rejection is preferred because it exposes client bugs.

### Database protection

Add or update a trigger so a non-service, non-Super Admin actor cannot change `profiles.role`.

The trigger must reject:

- Self-promotion.
- Self-demotion.
- Public account-type changes.
- TTO/IP Admin role changes.
- Direct browser updates that include a role change.

The only valid role-change path is the protected Super Admin endpoint.

### Correction request

If a user selected the wrong account type, the UI should direct them to contact administration. It must not expose a role selector or self-service correction button.

## 5. Email Verification

### Better Auth configuration

Update `lib/auth.ts` to:

- Set `requireEmailVerification` to `true`.
- Add a verification-email sender using the existing SMTP transporter.
- Set a finite verification-link expiration.
- Keep password-reset delivery on the same configured transport.
- Return a controlled configuration error when production SMTP is missing.

The verification sender must include:

- Application name.
- User email address.
- Signed verification link.
- Expiration guidance.
- A support contact instruction.

### Sign-in behavior

Better Auth must reject sign-in for an unverified user. The application must not create an authenticated application session that can reach protected routes before verification.

The sign-in UI must show:

- Verification required.
- Resend verification action.
- Email address being verified.
- Expired-link recovery.

The resend action must be rate-limited by account and IP address.

### Profile creation timing

The profile must be created after verified account creation, using the selected public account type. If the account type is not available at verification time, the user must complete a controlled account-type step before dashboard access.

Do not create a privileged profile from signup metadata.

### Google sign-in

Google remains available. A Google account may proceed only when the provider reports a verified email. The user must still choose a valid public account type if one was not already recorded.

Google sign-in must not bypass:

- Profile creation.
- Account-type validation.
- Protected-route authorization.
- Privileged-role restrictions.

### Required environment configuration

Production must configure:

```env
SMTP_HOST=...
SMTP_PORT=...
SMTP_SECURE=true
SMTP_USER=...
SMTP_PASSWORD=...
SMTP_FROM=...
BETTER_AUTH_URL=...
BETTER_AUTH_SECRET=...
```

The sending domain must publish SPF, DKIM, and DMARC records.

## 6. Dashboard Routing

### TTO/IP Admin routes

Allow only:

```text
/dashboard/admin/overview
/dashboard/admin/disclosures/:id
```

The disclosure detail route may contain review tools, findings, document requests, and message actions.

Deny:

```text
/dashboard/admin/users
/dashboard/admin/decisions
/dashboard/admin/settings
/dashboard/admin/reports
```

If a TTO/IP Admin navigates directly to a denied route, return a forbidden state or redirect to `/dashboard/admin/overview`.

### Super Admin routes

Super Admins may access all administrative pages, including user management, final decisions, reports, and settings.

Frontend route guards are only a usability layer. Every API endpoint must perform its own server-side role check.

## 7. Solo Researcher IP Questions

### Question flow

Add a contributor ownership question before the contributor list:

```text
Are you the sole researcher or contributor for this work?
```

Choices:

- Yes, I am the sole researcher.
- No, other people contributed.
- I am not sure.

### Stored answer

Store structured answers rather than relying only on display text:

```json
{
  "is_sole_researcher": true,
  "contributors": [
    {
      "name": "Researcher's own name",
      "role": "Researcher"
    }
  ]
}
```

When the researcher selects Yes:

- Use the authenticated user's name.
- Include that name as the only contributor.
- Do not require another contributor row.
- Allow the researcher to continue through all remaining questions.

When the researcher selects No:

- Require contributor names and roles.
- Allow additional contributors.

When the researcher selects I am not sure:

- Allow submission with an explicit uncertainty flag.
- Display the uncertainty to reviewers.

Reviewers must see the sole-researcher state clearly in the disclosure workspace.

## 8. Technical Brief and Administrative Document Requests

### Request model

Use a request record linked to the disclosure and project. A request record is preferable to a boolean because it supports multiple document requests and a complete audit trail.

Recommended table:

```text
ip_disclosure_requests
```

Recommended columns:

```text
id
disclosure_id
project_id
requested_by
request_type
message
status
created_at
fulfilled_at
fulfilled_file_id
```

Recommended request types:

```text
supporting_document
technical_brief
revised_technical_brief
```

Recommended statuses:

```text
open
fulfilled
cancelled
```

### Request permissions

TTO/IP Admin and Super Admin may create requests. A researcher cannot create a request for themselves.

The request endpoint must verify that:

- The disclosure exists.
- The project is linked to the disclosure.
- The caller is an authorized reviewer.
- The request type is valid.
- The request contains a meaningful message.

### Upload permissions

The researcher may upload only when an open matching request exists.

The upload endpoint must verify:

- Authenticated researcher identity.
- Disclosure ownership.
- Active request status.
- Correct request type.
- File size and MIME type.
- Malware scan state.
- Storage object ownership.

The UI may disable a button, but the API must reject unauthorized uploads even if a user calls it directly.

### Administrative cooperative file section

Render one shared section in the researcher disclosure workspace:

```text
ADMINISTRATIVE COOPERATIVE FILE INTERACTION
```

The section contains:

- `Open Message Thread`.
- `Upload Requested Document`.
- `Submit Updated Technical Brief`.

The upload actions remain visible but disabled until the related request is open. If no request exists, show the disabled state and explain that an administrator must request a document first.

Do not render duplicate upload placeholders in separate dashboard sections.

### Existing project form

Keep the existing technical brief field for compatibility. The initial form may display the field or placeholder, but it must not permit an upload unless the server confirms an authorized request. The safer initial state is a disabled field with explanatory text.

## 9. Administrative Review Messaging

### Request lifecycle

When a TTO/IP Admin or Super Admin requests an update or document:

1. Create or update an `ip_disclosure_requests` row.
2. Transition the disclosure to `researcher_action_required` where appropriate.
3. Save the reviewer message and request type.
4. Create a project-linked message addressed to the researcher.
5. Set the message unread.
6. Include `project_id` and `disclosure_id`.
7. Create a notification entry or notification-compatible message record.
8. Show the request under My Disclosures.
9. Enable only the relevant upload action.

### Message metadata

Every review message should carry:

```text
project_id
request_id
request_type
sender_id
recipient_id
read
created_at
```

If the existing `eois` table is retained for messaging, add the disclosure/request linkage required to make the thread contextual. A dedicated message table may be introduced later, but the current implementation must not lose project linkage.

### Researcher reply paths

The researcher must be able to reply from:

- The normal Messages panel.
- `Open Message Thread` in the administrative cooperative file section.
- The disclosure detail area under My Disclosures.

All reply paths must open the same project-linked conversation and preserve the disclosure/request identifiers.

### Message authorization

Reject arbitrary project-linked messages unless:

- The sender is the project owner/researcher and the recipient is an authorized reviewer; or
- The sender is an authorized reviewer and the recipient is the disclosure researcher.

Do not allow a caller to select an arbitrary recipient for an unrelated project.

## 10. Project Detail and Researcher Dashboard Actions

### Public project detail

Remove `Manage Disclosure` and `Withdraw Record` from `pages/ProjectDetail.tsx`.

The page remains a read/view page with allowed public actions such as sharing, bookmarking, and connecting with the PI where applicable.

### Researcher dashboard

Keep Manage and Withdraw in the researcher dashboard.

Recommended status rules:

| State | Manage | Withdraw |
|---|---:|---:|
| Draft | Yes | Yes |
| Submitted | Restricted | Yes, with confirmation |
| Admin review | No direct edit | Yes, creates removal request |
| Researcher action required | Yes | Yes |
| TTO review | No direct edit | Yes, creates removal request |
| Super Admin review | No direct edit | Yes, creates removal request |
| Published | No direct edit | Yes, creates removal request |
| Rejected | Yes for resubmission | Yes |
| Confidential hold | Only when requested | Yes, creates removal request |
| Deleted | No | No |

The server must enforce the same state rules.

## 11. Project Removal and Final Deletion

### Removal request

Add a removal request state to the project/disclosure workflow. Recommended values:

```text
none
requested
publicly_withdrawn
deleted
```

Recommended fields:

```text
removal_requested_at
removal_requested_by
publicly_withdrawn_at
final_deleted_at
final_deleted_by
removal_reason
```

### Researcher action

The researcher confirms the removal request. The server then:

- Sets public visibility to private or withdrawn.
- Removes the project from public queries.
- Prevents new public signed URLs.
- Revokes or invalidates existing application-issued access paths where possible.
- Hides project images from public delivery.
- Adds the record to the Super Admin removal queue.
- Sends the researcher the 14-day processing message.

This is not final deletion.

### Super Admin final delete

Only Super Admin may call the final delete endpoint:

```text
POST /api/admin/projects/:projectId/final-delete
```

The endpoint must:

1. Authenticate the caller.
2. Require Super Admin.
3. Confirm a removal request exists.
4. Write a deletion audit event before destructive operations.
5. Delete project-linked storage objects.
6. Delete disclosure files and request records.
7. Delete findings, links, decisions, events, and access requests.
8. Delete project-linked messages where the retention policy permits.
9. Delete project images and technical briefs.
10. Remove project embeddings and search records.
11. Delete the project record.
12. Mark the removal operation complete.
13. Return a clear completion result.

The operation must be transactional for database records. Storage cleanup must be retried safely if a provider operation fails.

The UI must use a destructive confirmation requiring the Super Admin to type a confirmation phrase. The final action is immediate and cannot be undone through the application.

Supabase backups may retain historical copies according to the provider's retention policy. Application deletion does not erase provider backups immediately.

## 12. Database and RLS Changes

### Profiles

- Replace `Admin` with `Super Admin`.
- Add `TTO/IP Admin` to the allowed privileged role values.
- Remove public role updates.
- Restrict role changes to the Super Admin service path.
- Keep profile reads limited to approved fields and authorization contexts.

### IP disclosure requests

Create `public.ip_disclosure_requests` with foreign keys to:

- `ip_disclosures`.
- `projects`.
- `profiles` for requester.
- `ip_disclosure_files` when fulfilled.

Enable RLS.

Allow:

- Authorized reviewers to create and manage requests.
- The disclosure researcher to read requests for their own disclosure.
- Super Admins to read and manage all requests.

Do not allow a researcher to create, alter, cancel, or mark their own request fulfilled.

### Messages

Ensure project-linked messages can carry disclosure and request identifiers. Restrict message creation to valid project participants and authorized reviewers.

### Projects

Add or complete removal fields and indexes. Public project policies must exclude records with a removal request or public withdrawal state.

### Storage

- Keep the `projects` bucket private.
- Keep project image delivery behind the application authorization route.
- Allow file access only to owners, authorized reviewers, approved request participants, or Super Admins.
- Remove direct public project bucket policies.

### Verification

Extend `docs/database/supabase_rls_verify.sql` to verify:

- No `Admin` role rows remain.
- TTO/IP Admin cannot use final-decision policies.
- Super Admin policy exists.
- Public users cannot update `profiles.role`.
- Request records have RLS.
- Unrequested technical-brief uploads are denied.
- Removed projects are excluded from public policies.
- Project storage remains private.
- Final deletion is service/server mediated.

## 13. Migration Order

### Staging first

1. Take a database backup.
2. Apply the role migration in staging.
3. Apply the account-type and RLS migration.
4. Apply the disclosure request schema migration.
5. Apply removal fields and indexes.
6. Deploy backend authorization changes.
7. Deploy email verification changes.
8. Deploy frontend changes.
9. Run the role matrix tests.
10. Run the RLS verification suite.
11. Test SMTP verification and resend behavior.
12. Test technical-brief request gating.
13. Test project removal and final deletion with test files.
14. Test backup/restore behavior.

### Production

1. Back up Supabase.
2. Run the preflight role count query.
3. Migrate `Admin` to `Super Admin`.
4. Verify no generic `Admin` rows remain.
5. Apply role constraints and database protection.
6. Apply disclosure request and removal schema changes.
7. Deploy backend changes.
8. Deploy frontend changes.
9. Configure and verify SMTP.
10. Run `supabase_rls_verify.sql`.
11. Test one verified signup.
12. Test one TTO/IP review request.
13. Test one researcher reply.
14. Test one document request and upload.
15. Test one removal request and Super Admin final delete using a non-production test record.

Do not run the fresh-install SQL against a data-bearing production database.

## 14. API Contract Changes

Recommended endpoints:

```text
POST /api/auth/resend-verification
PATCH /api/admin/users/:userId/role
POST /api/ip/disclosures/:id/requests
GET /api/ip/disclosures/:id/requests
POST /api/ip/disclosures/:id/requests/:requestId/files
POST /api/projects/:id/request-removal
POST /api/admin/projects/:id/final-delete
```

Existing endpoints that require changes:

```text
POST /api/profile/update
POST /api/eois
POST /api/ip/disclosures/:id/decision
POST /api/ip/disclosures/:id/findings
POST /api/ip/disclosures/:id/complete-tto
GET /api/admin/overview
```

Every endpoint must return consistent status codes:

- `401` for missing authentication.
- `403` for insufficient role or ownership.
- `404` for unavailable resources.
- `409` for invalid workflow state.
- `422` for validation errors.
- `500` only for unexpected server failures.

## 15. Testing Requirements

### Roles

- Existing `Admin` becomes `Super Admin`.
- No `Admin` role remains accepted.
- Public signup cannot create privileged roles.
- TTO/IP Admin sees only overview and disclosure detail/review pages.
- TTO/IP Admin cannot make final decisions.
- Super Admin can make final decisions.
- Only Super Admin can promote privileged roles.
- Users cannot change their account type.

### Email

- Verification email is sent.
- Unverified sign-in is rejected.
- Verification link succeeds.
- Expired verification link fails safely.
- Resend is rate-limited.
- Verified signup preserves the selected account type.
- Google verified accounts follow the same profile rules.

### Disclosure

- Sole researcher can use their own name and proceed.
- Multiple contributors remain supported.
- Reviewer request creates `researcher_action_required` where appropriate.
- Review request creates a project-linked unread message.
- Researcher sees the request under My Disclosures.
- Researcher can reply in both required locations.

### Technical briefs

- Upload control exists but is disabled without a request.
- API rejects direct upload without an open request.
- TTO/IP Admin can request a technical brief.
- Super Admin can request a technical brief.
- Researcher can upload after the request.
- Duplicate administrative upload boxes are not rendered.

### Project actions

- Public project detail has no Manage or Withdraw controls.
- Researcher dashboard retains Manage and Withdraw.
- Published project withdrawal creates a removal request.
- Removal immediately hides the project publicly.
- Super Admin final delete removes all application records and files.
- Final delete cannot be performed by a researcher or TTO/IP Admin.

## 16. Completion Criteria

The implementation is complete only when:

- No application or SQL authorization path treats `Admin` as an active role.
- Existing Admin users are migrated to Super Admin without losing profile data.
- Account type is immutable for normal users.
- Email verification is mandatory before sign-in.
- TTO/IP Admin permissions are limited to overview and disclosure review.
- Super Admin has all administrative permissions.
- Solo researchers can complete the IP questionnaire using their own name.
- Technical brief upload requires a reviewer request.
- Review requests create project-linked researcher messages and notifications.
- Researchers can reply from Messages and My Disclosures.
- Public project detail has no Manage or Withdraw controls.
- Researcher dashboard retains those controls with state restrictions.
- Removal immediately removes public visibility.
- Super Admin final deletion is immediate after confirmation.
- RLS verification passes.
- Lint, build, and all tests pass.
