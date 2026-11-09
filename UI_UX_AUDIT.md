# UI/UX Audit and Implementation Tracker

## 1. Summary

The UG Virtual Industry Hub uses React 19, TypeScript, Vite, Tailwind CSS 4,
React Router hash-based data router, Lucide, Motion, and i18next. React hooks hold workflow
state; Context provides toast feedback. Primary journeys are public discovery,
signup/verification, onboarding, project disclosure/review, and messaging.
Existing strengths include lazy pages, responsive utilities, global focus
outlines, typography helpers, and light/dark preferences. The highest priorities
are reliable feedback, keyboard access, route orientation, and long-form safety.

Baseline source-based scores: Visual consistency 6/10; Accessibility 4/10;
Responsiveness 6/10; UX clarity 5/10; Performance 6/10. These are not browser scores.

Discovery: package.json; vite.config.ts; App.tsx; index.css; lib/dashboardRouting.ts.
Public routes: /, /projects, /projects/:id, /researcher/:id, /products, /news,
/privacy, /terms, /forgot-password, /reset-password, /verify-email, /admin/login.
Dashboard routes: overview, matches, messages, profile, disclosures, specialist
review, access requests, and admin overview/users/projects/news/audit/decisions.
Shared UI: Navbar, Footer, AuthModal, ToastProvider, DashboardNavigation,
DashboardHeader, ImageWithFallback, disclosure and administration components.

## 2. Findings table

Locations name components where implementation has shifted original line numbers.

| ID | Area | Issue | Location (file:line or component) | Impact | Severity | Effort | Recommended fix |
|---|---|---|---|---|---|---|---|
| A01 | Navigation | Hash router selection used browser pathname | DashboardNavigation/MobileNav | Wrong mobile active tab | High | S | Use router location |
| A02 | Accessibility | Inconsistent modal focus behavior | AuthModal; App/logout dialog | Keyboard focus escapes | High | M | Shared focus lifecycle |
| A03 | Feedback | Resend success rendered as error | AuthModal | Misleading signup feedback | High | S | Separate success state |
| A04 | Forms | Unassociated labels and unlabeled selects | AuthModal | Unnamed fields | High | S | IDs and accessible names |
| A05 | Copy | Developer-only auth recovery advice | AuthModal | User confusion | High | S | User-oriented recovery |
| A06 | Accessibility | Hidden upload input cannot receive focus | DisclosureFiles | Upload inaccessible by keyboard | High | S | Focusable native file control |
| A07 | States | File loading failures become empty list | DisclosureFiles | Missing evidence mistaken for no files | High | S | Inline retryable error |
| A08 | States | Queue errors resemble empty results; delete lacks pending state | AdminRemovalQueue | Destructive-action uncertainty | High | S | Explicit error and per-row pending |
| A09 | Contrast | White on #0891b2 approximately 3.68:1 | index.css/@theme | Low small-text contrast | High | S | Darker action teal |
| A10 | Feedback | Toasts lack live announcements and named dismissal | ToastContext | Feedback not announced | High | S | Live region and named button |
| A11 | Session | Missing profile fabricates Researcher identity | App/loadProfile | Wrong workspace context | High | M | Explicit recovery state |
| B01 | Forms | Disclosure draft only saved at submit | ProjectDisclosureWizard | Lost long-form work | High | M | Save draft and dirty state |
| B02 | Forms | Failed draft load treated as new draft | ProjectDisclosureWizard | Blank data mistaken for saved state | High | S | Block until load succeeds |
| B03 | UX | No contextual reviewer reply in disclosure record | ResearcherDisclosureWorkspace | Context switching | Med | M | Project-linked composer |
| B04 | Code | Duplicated mobile/desktop Messages markup | MessagesPage | UI drift | Med | L | Shared list/thread/composer |
| B05 | Filtering | Apply button only closes live filters | Projects | Ambiguous model | Med | M | Accurate copy and URL state |
| B06 | Code | Large onboarding and overview components | Onboarding; ResearcherOverviewPage | Costly UI maintenance | Med | L | Extract coherent sections |
| C01 | Images | Fallback source does not follow prop changes | ImageWithFallback | Stale images | Med | S | Reset fallback by source |
| C02 | Motion | Hero rotates automatically without pause | Home | Distracting changing content | Med | M | Pause and reduced motion |
| C03 | Theme | Independent hook instances control one document | useSystemTheme; ThemeSwitcher | Theme state drift | Med | M | Single shared state |
| C04 | Polish | Unknown paths redirect Home | App/routes | Broken links concealed | Med | S | Helpful Not Found |
| C05 | Images | Eager below-fold and hidden hero images | Home; Projects | Network contention | Med | M | Loading priority and lazy images |
| C06 | Theme | Autofill is dark regardless of theme | index.html | Light-mode inconsistency | Low | S | Theme-aware autofill |

## 3. Quick wins

A01, A03, A04, A05, A06, A07, A08, A09, A10, and B02.

## 4. Design system recommendations

- Semantic action teal, navy, surface, muted text, border, and status pairs.
- 4px spacing scale; 44px interaction targets; 8px control/12px card/16px dialog radii.
- Existing typography helpers expanded into body/label/metadata roles.
- Shared Button/IconButton with pending, disabled, and focus-visible states.
- Shared dialog lifecycle with focus containment/restoration and inert background.
- FormField with label, hint, error, and aria-describedby.
- AsyncState with loading/empty/error and retry actions.
- ImageWithFallback with source reset and deliberate loading priority.
- Shared message primitives before further responsive variants.

## 5. Phased roadmap

### Phase A: code, test, iterate, document

Implemented: router-based mobile selection; focus lifecycle for auth/logout;
signup labels and user-facing recovery; resend success status; native accessible
upload; file load errors/retry; queue pending/errors; contrast improvements;
toast announcements/dismissal; explicit session/profile recovery.

Checks: TypeScript passed; 22 test files / 111 tests passed at this checkpoint.
New interaction tests exercise Tab/Shift+Tab, Escape, focus restoration, and
router-aware navigation. Browser geometry and screen readers remain unverified.

### Phase B

Implemented in this cycle:
- Explicit Save draft for incomplete disclosure answers using the existing API.
- Load failure blocks editing until retry; no silent replacement with a blank draft.
- Dirty-state indicator, browser unload warning, and SPA route-change confirmation.
- Save-and-leave waits for draft persistence; failed saves keep the route blocked with visible feedback.
- Inline validation summary links select the incomplete question.
- Contextual reviewer reply composer preserves failed reply text and disclosure IDs.
- Shared Button/AsyncState and one MessageReplyComposer for mobile and desktop.
- Project filters/search/sort round-trip through the URL, with truthful Show results copy.
- Project failure and empty states are separate; retry opts into service error propagation.

Focused tests passed for draft retry/save, reply recovery/context, URL filter restoration,
shared composer upload state, and failed project loading/retry.

Completed in the finishing pass:
- Replaced the 1,700-line Onboarding monolith with a small controller plus
  onboardingConfig, SetupFields, SetupSummary, and useProfileSetup modules.
- Preserved existing questionnaire answer keys and role-specific API inputs.
- Made the signup account role read-only; organization representation remains selectable for partner/investor roles.
- Added reusable FormField association for labels, hints, errors, and required state.
- Migrated onboarding, recipient selection, and discovery filters to FormField.
- Consolidated Messages into one responsive ThreadList, MessageThread,
  ComposeDialog, and MessageReplyComposer, with loading/error/retry handling.
- Fixed inbox filtering so conversations remain visible after the user replies.
- Removed obsolete hidden researcher upload markup, handlers, and state;
  replaced the section with a link to the current disclosure workflow.
- Added UI phrase resources for English, French, Twi, and Kiswahili in refactored
  journeys. Non-English resources are lazy-loaded; API errors, research content,
  and uncovered technical taxonomy terms retain their original/English text.
- Added guard logic for nested dialogs, message drafts, and onboarding exits.

### Phase C

Implemented in this cycle:
- Shared external theme store synchronizes multiple controls and the document.
- Images recover when src changes; default lazy decoding/loading, eager priority hero.
- Responsive source widths for the known Unsplash transformation API only;
  signed storage URLs and local image endpoints are never rewritten.
- Only the active hero image mounts; pause/resume and reduced-motion behavior.
- MotionConfig respects reduced motion; CSS covers custom animations/transitions.
- Theme-aware autofill, readable muted text, differentiated dark shadow levels.
- Not Found route, route-specific titles, basic metadata, skip link, offline feedback.
- Document language follows the selected locale.
- Dynamic viewport sizing for dashboard and messaging shell.

Tests cover image recovery, theme synchronization, offline/reconnect feedback,
Not Found navigation, dialog focus, route selection, browser layouts, and selected
accessibility regions. No improved Lighthouse score is claimed.

## Verification and remaining work

Development-only test tools: jsdom, @testing-library/react, @playwright/test,
and @axe-core/playwright. The existing React/Router/Tailwind stack is retained.
No commit or database migration was performed for this UI cycle.

First-cycle checkpoint (superseded by the finishing-pass results below):
- `npm run lint` passed (TypeScript compilation check).
- `npm test -- --run` passed: 25 test files, 121 tests.
- `npm run build` passed for client and server bundles.
- `git -c core.safecrlf=false diff --check` passed.
- Added 12 interaction/regression tests across uiInteractions, disclosureUi,
  projectDiscoveryUi, and uiPolish. jsdom is not a substitute for real-device testing.

Iteration caught and fixed two issues before the final pass: atomic URL reset for
multiple filters, and the discovery service swallowing errors needed by the retry UI.

### Finishing-pass browser verification

Final checks passed:
- `npm run lint` (TypeScript).
- `npm test -- --run`: 26 files, 129 tests.
- `npm run test:browser`: 8 Chrome tests.
- `npm run build`: client and server bundles.
- `git -c core.safecrlf=false diff --check`.

Headless installed Chrome, fixture API responses, no live account or Supabase mutation:
1. Discovery/header controls at 320, 375, 768, and 1440 CSS pixels.
2. Named filter controls, Escape dismissal, and focus restoration.
3. French onboarding rendering and document language.
4. Signup focus containment and scoped axe WCAG A/AA checks.
5. Onboarding validation and unsaved SPA navigation.
6. Mobile messaging after an outgoing reply, preserving project/disclosure IDs.
7. Scoped dark-mode onboarding form axe checks.
8. Reduced-motion home slideshow remains paused.

The browser pass found two real defects and the fixes were retested: a clipped
mobile menu at 320px and an undersized confirmation-password visibility control.
Targeted axe checks assert no serious/critical findings in the scanned regions;
they do not establish whole-application WCAG conformance.

### Running the checks

```text
npm run lint
npm test -- --run
npm run test:browser
npm run build
git diff --check
```

Browser tests use installed Chrome by default. Set UI_TEST_BROWSER=msedge to
use installed Edge, or install a Playwright-supported browser and select its channel.
Playwright starts a dedicated Vite UI server on 127.0.0.1:4173 and mocks API calls.
Fixtures use example.test identities. Browser artifacts are ignored by Git.

### Remaining validation / scope boundaries

- Native-speaker review of Twi/Kiswahili/French, particularly technical taxonomy;
  not every legacy admin/report phrase is covered by the new UI namespace.
- Physical devices, Safari/Firefox, 200%/400% zoom, and screen readers.
- Full-page contrast/axe checks across all roles and content combinations.
- Production LCP/INP/CLS and network measurements. Workflow chunks are smaller,
  but data-router support adds vendor code; do not infer overall speed from one chunk.
- Live email verification, AI services, signed attachments, and real-account workflows.

## 6. Unverified / needs runtime testing

- Real email callback arrival, expired verification links, and session recovery.
- Screen-reader announcements and physical-device upload/keyboard behavior.
- Zoom, mobile software keyboards, and long translated labels beyond tested fixtures.
- Contrast of gradients, overlays, focus, hover, and dark surfaces.
- LCP/INP/CLS, image transfers, and heavy document routes on mobile devices.
- End-to-end disclosure/reviewer replies and removal with real test accounts.

jsdom and Chrome fixture tests are regression checks, not accessibility certification.
No live Supabase migrations are required for these UI-only improvements.
