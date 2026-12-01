# Dashboard UI Guidelines

This document defines the visual language for `/dashboard/overview` and the role-specific overview workspaces.

## Design Direction

The dashboard uses a clean research-operations workspace aesthetic:

- Warm, very light page background: `#f7f9fc`.
- University navy for headings and primary actions.
- Teal for active states, progress, and positive action.
- Amber or gold only for attention and pending states.
- Borders and surface contrast should do most of the visual separation.
- Shadows should remain soft and sparse, not define every card.
- Use whitespace and type scale to create hierarchy.

## Typography

Inter remains the primary typeface, with system fallbacks defined in `index.css`.

- Page and workspace headings: `20px` to `32px`, semibold or bold.
- Section headings: `18px` to `22px`, semibold.
- Body copy: `13px` to `15px`, regular or medium.
- Metadata: `11px` to `12px`, regular or medium.
- Use uppercase only for short labels such as status, role, or data category.
- Avoid large tracking values for normal headings and body text.
- Use line height and spacing instead of extra font weight to separate content.

## Shared Primitives

Shared dashboard styling belongs in:

- `components/dashboard/DashboardPrimitives.tsx`
- `components/dashboard/DashboardWidgets.tsx`
- `pages/Dashboards.tsx`

`StatCard` is for high-level metrics only. It should contain one value, one readable label, and an optional short trend. Do not place paragraphs or multiple actions inside it.

`SectionTitle` establishes the standard section heading and subtitle. Do not recreate section heading styles in role pages unless the section is a special hero or data table.

`UnifiedDashboardProfile` is the role workspace header. Its action must be the primary action for that role, for example `New Project Disclosure`, `Explore Research`, or `Post New Challenge`.

`HubStreamSidebar` and `BookmarkedProjectsList` use compact list rows. Avoid turning each item into a large elevated card.

## Layout Rules

Connected navigation and verification details are documented in [dashboard-consistency-pass.md](dashboard-consistency-pass.md).

- The dashboard content is centered at a maximum width of `1440px`.
- Use a main column and secondary column for content-heavy workspaces.
- Use `gap-5` or `gap-6` for primary layout rhythm.
- Use `gap-3` or `gap-4` inside lists and metric groups.
- Mobile layouts must remain single-column without horizontal scrolling.
- Sidebar modules should move below the main content on small screens.
- Keep one dominant action visible near the top of each role overview.
- Use `dashboardNavigationItems()` for both dashboard navigation layouts and `workspaceLinks.ts` for contextual disclosure/message links.
- Preserve bottom-navigation clearance through tablet breakpoints and add the device safe-area inset. Avoid responsive vertical-padding shorthands that overwrite this bottom clearance.
- On mobile, KPI groups should remain compact: three related metrics may share one row, with abbreviated labels and reduced icon/padding size.
- KPI cards should communicate a value quickly; do not give them enough height to compete with the primary workspace content on small screens.

## Role Priorities

### Researcher

Order content by work urgency:

1. Workspace identity and new disclosure action.
2. Disclosure metrics.
3. Active project or disclosure requiring attention.
4. Disclosure records.
5. Recent activity and supporting discovery panels.

Long workflow history, audit entries, and detailed upload controls should remain expandable or bounded. Do not allow timelines or interaction lists to determine unlimited page height.

### Researcher overview redesign

The reference concept is [`dashboard-overview-mockup.svg`](dashboard-overview-mockup.svg).
The implementation uses real account data, with no sample counts, dates, projects, or new backend endpoints.

- `components/dashboard/OverviewPanels.tsx` contains the welcome header, clickable status metrics, attention panel, recent activity, discovery links, and loading skeleton.
- `ResearcherOverviewPage.tsx` composes these panels with the existing project workflow. Requests are accessed through Messages rather than an Interaction Hub section on the overview.
- `BookmarkedProjectsList` supports an optional `compact` presentation with loading, retry, empty, and bounded expanded-list states.
- Summary counts are based on disclosure status: Published; Submitted/Pending Review/Under Re-Review; Documents Requested/Edits Requested. Pending requests use the existing pending interaction status.
- Status metrics filter the project list and move focus to its section. Pending-request links open Messages.
- Recent projects are sorted by their latest available timeline timestamp or creation date. The first three are shown initially; the expanded list is bounded. Activity shows the latest four valid timeline entries.
- Attention items open the existing disclosure workspace. Matches and news panels link to the existing pages.
- Below `xl`, main content is a single column. Supporting panels follow it, using two columns on medium screens. At `xl`, the workspace uses a two-thirds main column and a one-third supporting column.
- Metrics use two columns on smaller devices and four on desktop. Primary actions stack full width on phones; controls use at least 44px touch targets.
- Existing client service methods accept an opt-in `throwOnError` flag so this view can show retry states instead of treating a failed request as an empty account. Other callers retain their previous behavior.

Browser coverage in `tests/browser/ui.spec.ts` exercises 320, 375, 768, 1024, 1440, and 1920px widths, real-data filtering, keyboard accordions, loading/error/empty states, and light/dark accessibility audits.

### Student

Prioritize:

1. Explore research action.
2. Recommended collaboration opportunities.
3. Active applications and their statuses.
4. Saved projects and hub activity.

Empty states should explain what the user can do next and provide one relevant action where possible.

### Partner and Investor

Prioritize:

1. Post challenge or discovery action.
2. Active challenges and response activity.
3. Venture portfolio.
4. Watchlist and trending research.

Use project imagery selectively. List rows should carry most portfolio content so the page remains scannable.

### Matches

The Matches workspace is an action-oriented discovery page, not a generic card grid:

- Keep the page heading and purpose visible above the Challenges and Projects & People switcher.
- Match cards should use readable project or person names, a short explanation, and one clear primary action.
- Scores are supporting metadata and must not overpower the name or action.
- On mobile, action buttons may stack full width; descriptions should remain at least `14px` when they carry decision context.
- Proposal editing must remain usable inside a bounded, vertically scrollable modal on short screens.

#### Matches presentation and interaction

- `components/matches/MatchUi.tsx` supplies shared search, score badges, empty/loading states, and the proposal dialog. Scores outside the supplied numeric 0–100 range are omitted; missing breakdown dimensions are labelled unavailable.
- Challenges and Projects & People stay mounted when switching categories, preserving search/filter state and avoiding repeated challenge generation requests on each tab switch.
- Challenge matches can be searched and filtered by existing match status. Active matches exclude dismissed records; dismissed matches remain accessible through the status filter.
- Projects and people can be searched together. Desktop uses two content columns at `xl`; smaller screens stack the sections and their primary actions.
- Lists initially show four results. Expanded lists and detailed score breakdowns have bounded scroll areas and can be collapsed again.
- Project cards provide both View project and Express interest. People cards provide chat and collaboration actions. Partner talent filtering, invitation, shortlist, and challenge creation continue using their existing services.
- Both proposal types use a portal-mounted dialog with focus containment/restoration, Escape dismissal, linked field labels, and a fixed footer inside a viewport-bounded shell. Failed sends preserve the edited subject/message with an inline error. Sending disables editing and duplicate submission.
- Changing a collaboration topic updates untouched template fields while preserving manually edited fields.
- Matching, profile processing, scoring, and submission endpoints remain unchanged. Opt-in client error propagation distinguishes failed loads from empty results, and request sequence checks prevent old results/rankings replacing newer data.
- Browser coverage exercises researcher and partner flows, existing message payloads, search/status changes, drafts after errors, missing matching profiles, keyboard focus, narrow and short screens, and light/dark accessibility.

### Profile preferences

- Language and appearance are managed in `Profile → Preferences`, alongside Account Management. Changes use the existing browser-saved i18next and theme preferences and apply immediately, independently of Save My Profile.
- Appearance supports Light, Dark, and System using the shared theme store. System follows device appearance changes.
- The public header has no language selector. Visitors use the labelled language field in the public footer.
- `LanguageSwitcher.tsx` is a shared native select for the footer and `ProfilePreferences.tsx`. It loads translations before switching, preserves the `i18nextLng` preference, and reports loading failures inline.
- Preferences is available through Profile navigation for standard accounts. Administrative workspaces do not include the Profile & identity page.
- New preference labels and status messages have English, French, Twi, and Kiswahili UI resources.

### Messages

Messages uses an inbox-first, Gmail-style layout rather than a narrow chat list and speech bubbles.

- Inbox rows display participant, subject, message preview, attachment indicator, and date. Unread conversations use stronger text; checkboxes and stars are separate from the open-conversation action.
- Inbox, Starred, Sent, and Drafts sit in a desktop folder rail and become a compact horizontal folder bar on smaller screens.
- Search covers conversation subjects, participants, and message bodies. Draft-folder search covers locally saved drafts. Unread filtering, twenty-row pagination, refresh, and bulk mark-as-read controls use the existing conversation/read APIs.
- Opening a row replaces the list with a full-width email thread. Back restores focus to the inbox row; previous/next navigate the current result set. Individual emails can be expanded/collapsed, and the reply editor follows the conversation rather than being pinned as a chat input.
- Compose opens a lower-right window on desktop and a full-height dialog on phones. It supports keyboard recipient selection, minimize/restore, Escape/close-to-save, attachments, and an explicit discard action. Send and attachment controls remain outside the scrolling editor area.
- `useMailboxState.ts` stores stars, known contact display names, reply drafts, and compose drafts in browser storage scoped by account ID. The UI identifies drafts as saved on this device. Account-keyed mailbox mounting prevents state leaking between signed-in users.
- Reply drafts are keyed by the existing project/participant conversation key and survive navigation and reload. Compose supports multiple saved drafts. Manually closing a draft preserves it; successful sending or explicit discard removes only that draft.
- `messageModel.ts` separates proposal tags, subject lines, readable text, and attachment metadata for presentation. The underlying message encoding and disclosure IDs are retained when sending replies.
- `Mailbox.tsx` owns mailbox state and existing service calls. `ThreadList.tsx`, `MessageThread.tsx`, `ComposeDialog.tsx`, `MailAttachment.tsx`, and `MessageReplyComposer.tsx` provide reusable presentation/editor pieces.
- Background updates skip hidden documents and overlapping requests. Old responses are ignored after unmount, successfully read message IDs remain read during refresh, and failed sends keep their drafts with an inline retryable error.
- Attachment opening uses the existing signed-URL helper for storage objects and reports access errors in the attachment tile.

Browser coverage includes desktop/mobile inbox and reading layouts, selection, stars, unread filtering, pagination, reply context, persistent drafts, compose recipient selection, minimizing/restoring, error recovery, keyboard containment, and light/dark accessibility.

### Admin

Admin pages may remain more data-dense than user dashboards. The visual priority should still be:

1. Review queues and alerts.
2. Pending decisions.
3. Operational metrics.
4. Historical tables and reports.

Do not force Admin tables into the lighter role-dashboard card pattern.

## Interaction Rules

- Hover states should clarify interactivity with border, text, or a small translation effect.
- Avoid animated pulses on persistent content except for an important live indicator.
- Preserve visible focus states for keyboard users.
- Use `prefers-reduced-motion` friendly transitions.
- Buttons should use sentence case unless they are short status labels.
- Expandable content must have a clear label and remain bounded when it can grow indefinitely.

## Data Integrity For Dashboard Widgets

- Watchlist data must come from `/api/bookmarks`, which scopes records to the authenticated server user. Do not build a watchlist from a global project list or trust a client-supplied user ID for ownership.
- Hub Stream data must come from `/api/projects/trending`. The server endpoint returns only `Public` projects with `Approved` or `Published` disclosure status.
- Trending order is based on persisted project engagement metrics, verified interaction counts, and a small recency boost. Do not use array order or the current user's private projects as a trending proxy.
- Project thumbnails must have a safe fallback when a stored or signed object is unavailable. A broken storage object must not collapse the layout or appear as a missing image icon.
- Bookmark and trending failures should fail closed to an empty state, not fall back to unrelated accounts or private project data.

## Verification Checklist

Before changing an overview page:

- Run `npm run dev` and inspect the authenticated role view at desktop and mobile widths.
- Check the first viewport for hierarchy, primary action, and readable type.
- Check empty, loading, and populated states.
- Check that long lists, timelines, and activity feeds do not create uncontrolled page growth.
- Run `npm run lint`.
- Run `npm test -- --run`.
- Run `npm run build`.
