# Dashboard consistency and navigation pass

## Navigation and device layout

- Desktop and mobile navigation use `dashboardNavigationItems()` in `lib/dashboardRouting.ts`. Nested routes select one destination, and administrative overview links use the role's canonical landing path.
- The standard four/five-item mobile navigation fits 320px screens. Larger administrative menus remain horizontally scrollable and bring the active destination into view.
- Navigation targets are at least 44px. Desktop sidebar collapse is keyboard-labelled, and active destinations expose `aria-current="page"`.
- Dashboard content uses bottom padding that includes the device safe area. Tablet top-padding rules no longer replace the bottom-navigation clearance.
- Workspace rendering is derived from the router location. A blocked route change retains the current workspace.
- Accepted page changes reset workspace scroll and focus the page heading or workspace region after lazy content commits. Query-only case selection retains its own focused position.
- Browser titles identify Overview, Profile, Matches, Messages, disclosure questions, and administrative sections.

## Contextual handoffs

`lib/workspaceLinks.ts` builds encoded, reloadable destinations:

| Source | Destination context |
| --- | --- |
| Overview document request or project workflow | `/dashboard/disclosures?project=…&section=requests` |
| Draft/revision return | `/dashboard/disclosures?disclosure=…` |
| Disclosure reviewer conversation | `/dashboard/messages?project=…&recipient=…&disclosure=…` |
| Match chat | `/dashboard/messages?recipient=…` |
| Notification selection | `/dashboard/messages?thread=…` |

The disclosure list resolves a target across pagination, expands its record, and focuses its requested-document section when applicable. Missing targets are identified with a return-to-list action. Manual case expansion updates the URL without adding a browser-history entry for every toggle.

Messages resolves the project, participant, and disclosure together. This avoids opening another reviewer's conversation for the same project. A known recipient can open a new addressed draft using the existing profile and message services; its project/disclosure metadata is retained. Returning to the inbox clears the consumed target. Legacy notification handoffs are copied before acknowledgement.

Replies prefer the explicitly selected disclosure when that disclosure exists in the conversation. Successful read operations update the dashboard's unread badge through the mailbox's existing message data.

## Shared UI and profile

- Shared summary cards use rounded bordered surfaces and wrapping, readable labels.
- Shared fields, profile fields, and disclosure/match search controls use 16px text on phones to avoid small-text focus zoom.
- Role overview headers use compact wrapping layouts and full-width phone actions.
- Hub Stream images use the existing fallback image component.
- Profile name, email, role, portfolio, password, and account-management fields have associated labels or accessible names.
- Profile photo controls are keyboard buttons. Profile dialogs render through a portal, contain focus, support Escape, and restore focus to their trigger. Their contents fit bounded viewport-height shells.
- The separate `/admin/login` page uses the University of Ghana brand lockup and a responsive sign-in layout. Administrative roles do not have a Profile & identity route or navigation item.
- Long disclosure sections are keyboard-focusable scroll regions.

## Verification scope

Automated browser checks use authenticated API fixtures for researcher, student, investor, and industry partner workspaces. They validate destination selection, browser back/reload, mobile navigation reachability, tablet action clearance, blocked navigation, profile dialog focus, and message request payloads. Unit coverage checks canonical destinations, nested active states, encoded context links, and exact reviewer/disclosure selection.

Commands:

```text
npm run lint
npm test -- --run --maxWorkers=2
npm run test:browser
npm run build
```

## Results

- TypeScript checks passed.
- 138 unit tests passed across 28 files.
- All 31 browser tests passed, including connected navigation, authenticated role fixtures, responsive layouts, and light/dark accessibility checks.
- Production build passed.
