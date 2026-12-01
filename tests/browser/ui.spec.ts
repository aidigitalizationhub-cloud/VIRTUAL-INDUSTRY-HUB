import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const userId = '11111111-1111-4111-8111-111111111111';
const reviewerId = '22222222-2222-4222-8222-222222222222';
const profile = { id: userId, email: 'researcher@example.test', name: 'Test researcher', role: 'Researcher', ai_profile: { semantic_summary: 'Test profile' } };
const conversation = [
  { id: 'reply', project_id: 'project-1', disclosure_id: 'case-1', sender_id: userId, recipient_id: reviewerId, user_name: 'Test researcher', message: 'Previous reply', read: true, created_at: '2026-01-01T11:00:00Z', projects: { title: 'Evidence project' } },
  { id: 'request', project_id: 'project-1', disclosure_id: 'case-1', sender_id: reviewerId, recipient_id: userId, user_name: 'Reviewer', message: 'Please provide evidence', read: false, created_at: '2026-01-01T10:00:00Z', projects: { title: 'Evidence project' } },
];

async function mockApi(page: Page, signedIn = false, onboarding = false) {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let data: unknown = {};
    if (path.endsWith('/get-session')) data = signedIn ? { user: { ...profile, emailVerified: true }, session: { id: 'fixture-session' } } : null;
    else if (path === '/api/profile/me') data = { profile: { ...profile, ai_profile: onboarding ? null : profile.ai_profile } };
    else if (path === '/api/public-projects' || path === '/api/projects/mine') data = { projects: [] };
    else if (path === '/api/eois/conversations') data = { eois: conversation };
    else if (path.includes('unread-count')) data = { count: 1 };
    else if (path === '/api/eois') data = { eoi: { id: 'sent' } };
    else if (path.includes('/news')) data = { news: [] };
    else if (path.includes('/bookmarks')) data = { bookmarks: [] };
    else if (path.includes('/eois')) data = { eois: [] };
    await route.fulfill({ json: data, headers: { 'Access-Control-Allow-Origin': 'http://127.0.0.1:4173', 'Access-Control-Allow-Credentials': 'true' } });
  });
  await page.route('**/rest/v1/**', (route) => route.fulfill({ json: [], headers: { 'Access-Control-Allow-Origin': '*' } }));
  await page.route('**/images.unsplash.com/**', (route) => route.abort());
  await page.route('**/fonts.googleapis.com/**', (route) => route.abort());
  await page.addInitScript(() => {
    if (!localStorage.getItem('ug_vih_theme_preference')) localStorage.setItem('ug_vih_theme_preference', 'light');
    if (!localStorage.getItem('i18nextLng')) localStorage.setItem('i18nextLng', 'en');
  });
}

test('public discovery and navigation fit narrow and wide screens', async ({ page }) => {
  await mockApi(page);
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/#/projects', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Research Pipeline' })).toBeVisible();
    await expect(page.getByLabel('Search research projects')).toBeVisible();
    if (width < 1024) {
      const menu = page.getByRole('button', { name: 'Open navigation menu' });
      await expect(menu).toBeInViewport();
      const bounds = await menu.boundingBox();
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    }
  }
});

test('project filter controls are named and keyboard dismissible', async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/projects', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Project filters' })).toBeVisible();
  await expect(page.getByLabel('Research track', { exact: true })).toBeVisible();
  const result = await new AxeBuilder({ page }).include('#project-filters').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(result.violations.filter((issue) => ['serious', 'critical'].includes(issue.impact || '')), JSON.stringify(result.violations, null, 2)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Filters', exact: true })).toBeFocused();
});

test('new onboarding controls render in the selected locale', async ({ page }) => {
  await mockApi(page, true, true);
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'fr'));
  await page.goto('/#/dashboard', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Vos objectifs' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continuer', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});

test('signup dialog contains focus and has no serious or critical axe findings', async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 375, height: 600 });
  await page.goto('/#/projects');
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await page.getByRole('button', { name: 'Login / Register', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(dialog.getByLabel('Full Name')).toBeVisible();
  for (let i = 0; i < 18; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }
  const audit = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(audit.violations.filter((issue) => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(audit.violations, null, 2)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('admin login rejects a standard account and signs out with a literal HTTP method', async ({ page }) => {
  await mockApi(page);
  let signOutBody: string | null = null;
  await page.route('**/api/auth/sign-in/email', route => route.fulfill({ json: { user: { ...profile, role: 'Researcher', emailVerified: true } } }));
  await page.route('**/api/auth/get-session', route => route.fulfill({ json: { user: { ...profile, role: 'Researcher', emailVerified: true }, session: { id: 'fixture' } } }));
  await page.route('**/api/auth/sign-out', route => {
    signOutBody = JSON.stringify(route.request().postDataJSON());
    return route.fulfill({ json: { success: true } });
  });
  await page.goto('/#/admin/login');
  await page.getByLabel('Administrative Email', { exact: true }).fill(profile.email);
  await page.getByLabel('Password', { exact: true }).fill('correct-password');
  await page.getByRole('button', { name: 'Verify Credentials & Enter Panel', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Access Denied');
  expect(signOutBody).not.toBeNull();
  expect(await page.evaluate(() => document.cookie)).not.toContain('better-auth.session_token');
});

test('onboarding validates accessible fields and protects an unsaved route change', async ({ page }) => {
  await mockApi(page, true, true);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/dashboard');
  await expect(page.getByRole('heading', { name: 'Your goals' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('highlighted');
  await page.getByLabel('Primary focus / area of expertise').fill('Molecular biology');
  await page.getByRole('checkbox', { name: 'Funding', exact: true }).check();
  await page.getByLabel('Research stage').selectOption('prototype');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Experience and CV' })).toBeVisible();
  await expect(page.getByLabel('Upload a CV (PDF or TXT)')).toBeVisible();
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page.getByRole('heading', { name: 'Experience and CV' })).toBeVisible();
});

test('mobile Messages keeps inbox context and preserves disclosure IDs when replying', async ({ page }) => {
  await mockApi(page, true);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/dashboard/messages');
  await expect(page.locator('h1').filter({ hasText: /^Messages$/ })).toBeVisible();
  await page.getByRole('button', { name: 'Open conversation: Evidence project', exact: true }).click();
  await expect(page.getByRole('paragraph').filter({ hasText: /^Please provide evidence$/ })).toBeVisible();
  await page.getByLabel('Reply message').fill('Here is my clarification');
  const request = page.waitForRequest((request) => request.url().endsWith('/api/eois') && request.method() === 'POST');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({ projectId: 'project-1', disclosureId: 'case-1', recipientId: reviewerId });
  await expect(page.getByLabel('Reply message')).toHaveValue('');
});

test('dark onboarding form has no serious or critical axe findings', async ({ page }) => {
  await mockApi(page, true, true);
  await page.addInitScript(() => localStorage.setItem('ug_vih_theme_preference', 'dark'));
  await page.goto('/#/dashboard', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Your goals' })).toBeVisible();
  await expect(page.locator('html')).toHaveClass(/dark/);
  const audit = await new AxeBuilder({ page }).include('form').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(audit.violations.filter((issue) => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(audit.violations, null, 2)).toEqual([]);
});

test('home slideshow respects reduced motion', async ({ page }) => {
  await mockApi(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/', { waitUntil: 'domcontentloaded' });
  const focusAreas = page.getByRole('group', { name: 'Choose a research focus', exact: true });
  await expect(focusAreas.getByRole('button', { name: 'Vaccine Innovation', exact: true })).toBeEnabled();
  const title = await page.locator('h1').textContent();
  await page.waitForTimeout(6500);
  await expect(page.locator('h1')).toHaveText(title!);
  await focusAreas.getByRole('button', { name: 'Pharmaceuticals', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Pharmaceuticals', exact: true })).toBeVisible();
  await focusAreas.getByRole('button', { name: 'Diagnostics', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Diagnostics', exact: true })).toBeVisible();
  await expect(focusAreas.getByRole('button', { name: 'Diagnostics', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

const overviewProjects = ['Published', 'Pending Review', 'Documents Requested', 'Edits Requested', 'Published'].map((status, index) => ({
  id: `overview-${index}`, title: index === 2 ? 'Rapid malaria diagnostic kit with a deliberately long research project title for narrow devices' : `Research project ${index + 1}`,
  description: 'Research overview fixture', department: 'Health sciences', status: 'Prototype Development',
  disclosure_status: status, research_area: 'Diagnostics Tools & Systems', visibility: 'Internal',
  created_at: `2026-01-0${index + 1}T10:00:00Z`, image_url: '',
  disclosure_timeline: [{ event: status, timestamp: `2026-01-0${index + 1}T10:00:00Z`, user_name: 'Reviewer' }],
}));

test('researcher overview is responsive and status cards filter real projects', async ({ page }, testInfo) => {
  const emptyImageWarnings: string[] = [];
  page.on('console', message => { if (message.text().includes('empty string') && message.text().includes('src')) emptyImageWarnings.push(message.text()); });
  await mockApi(page, true);
  await page.route('**/api/projects/mine', route => route.fulfill({ json: { projects: overviewProjects } }));
  for (const width of [320, 375, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#/dashboard/overview');
    await expect(page.getByRole('heading', { name: 'Needs your attention' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Welcome back, Test researcher' })).toBeVisible();
    const workspace = page.getByRole('region', { name: 'Workspace content' });
    await workspace.evaluate(element => { element.scrollTop = 0; });
    expect(await workspace.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    const action = page.getByRole('button', { name: /New.*Disclosure/i }).first();
    await expect(action).toBeInViewport();
    expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    if (width === 375 || width === 1440) await page.screenshot({ path: testInfo.outputPath(`overview-${width}.png`) });
    const projects = page.getByRole('region', { name: 'Your recent projects' });
    await page.getByRole('button', { name: /Published disclosures/ }).click();
    await expect(projects.getByRole('button', { name: 'Published', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(projects.getByRole('heading', { name: 'Research project 1', exact: true })).toBeVisible();
    await expect(projects.getByRole('heading', { name: 'Research project 5', exact: true })).toBeVisible();
    await expect(projects.getByRole('heading', { name: 'Research project 2', exact: true })).toHaveCount(0);
  }
  expect(emptyImageWarnings).toEqual([]);
});

test('researcher overview handles empty, loading and failed data without misleading counts', async ({ page }) => {
  await mockApi(page, true);
  await page.route('**/api/projects/mine', route => route.fulfill({ status: 503, json: { error: 'Offline' } }));
  await page.goto('/#/dashboard/overview');
  await expect(page.getByRole('heading', { name: 'Your overview could not be loaded' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Published disclosures/ })).toHaveCount(0);
  await page.route('**/api/projects/mine', async route => {
    await new Promise(resolve => setTimeout(resolve, 500));
    await route.fulfill({ json: { projects: [] } });
  });
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Loading researcher overview' })).toBeVisible();
  await expect(page.getByText('Your research journey starts with your first disclosure.')).toBeVisible();
  await expect(page.getByText('No disclosure edits or document requests need your attention.')).toBeVisible();
});

test('overview accordions are keyboard accessible and the redesigned panels pass axe', async ({ page }) => {
  await mockApi(page, true);
  await page.route('**/api/projects/mine', route => route.fulfill({ json: { projects: overviewProjects } }));
  await page.route('**/api/eois/received', route => route.fulfill({ json: { eois: [{
    id: 'overview-request', project_id: 'overview-4', user_name: 'Industry partner',
    message: '[EXPRESSION_OF_INTEREST] We would like to discuss collaboration.', status: 'pending',
    created_at: '2026-01-06T10:00:00Z', projects: { title: 'Research project 5' },
  }] } }));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/dashboard/overview');
  await expect(page.getByRole('heading', { name: 'Needs your attention' })).toBeVisible();
  const workflow = page.getByRole('button', { name: 'Workflow status for Research project 5' });
  await workflow.focus();
  await page.keyboard.press('Enter');
  await expect(workflow).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Enter');
  await expect(workflow).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('region', { name: 'Interaction Hub' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'View 1 pending request in Messages' })).toBeVisible();
  for (const dark of [false, true]) {
    if (dark) await page.getByRole('button', { name: 'Toggle light and dark theme' }).click();
    for (const section of [page.getByRole('heading', { name: 'Welcome back, Test researcher' }), page.getByRole('region', { name: 'Your recent projects' })]) {
      await section.scrollIntoViewIfNeeded();
      const audit = await new AxeBuilder({ page }).include('[aria-label="Workspace content"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
      expect(audit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(audit.violations, null, 2)).toEqual([]);
    }
  }
  await page.getByRole('button', { name: /Pending requests/ }).click();
  await expect(page).toHaveURL(/#\/dashboard\/messages$/);
  await expect(page.locator('h1').filter({ hasText: /^Messages$/ })).toBeVisible();
});

const disclosureCases = ['researcher_action_required', 'draft', 'tto_review', 'published', 'restricted', 'submitted', 'rejected'].map((status, index) => ({
  disclosure: {
    id: `disclosure-${index}`, project_id: `project-${index}`, researcher_id: userId, status,
    route: status === 'draft' ? null : 'tto_review', answers: { possible_ip: { value: 'yes', text: 'A new diagnostic approach.' } },
    tto_opt_out: false, version: 1, created_at: '2026-01-01T10:00:00Z', updated_at: `2026-01-${String(20 - index).padStart(2, '0')}T10:00:00Z`,
    requested_documents: index === 0 ? [{ id: 'request-1', request_type: 'supporting_document', message: 'Please provide the laboratory validation report and supporting evidence for this disclosure.', requested_by: reviewerId, status: 'open', created_at: '2026-01-19T10:00:00Z' }] : [],
  },
  project: { id: `project-${index}`, title: index === 0 ? 'Rapid malaria diagnostics with a deliberately long project title for narrow screens' : `Disclosure research ${index + 1}`, description: 'A university research project with supporting laboratory evidence.', department: 'Health sciences', research_area: 'Diagnostics', trl: 4 },
  findings: index === 0 ? [{ id: 'finding-1', disclosure_id: `disclosure-${index}`, author_id: reviewerId, author_role: 'TTO/IP Admin', category: 'evidence', title: 'Additional evidence needed', body: 'Please clarify the validation results in your supporting documents.', severity: 'medium', source_type: 'reviewer', visibility: 'shared_researcher', is_preliminary: false, created_at: '2026-01-19T10:00:00Z' }] : [],
  links: [], files: [{ id: `file-${index}`, original_name: 'A-very-long-supporting-evidence-document-filename-for-mobile-layout.pdf', scan_status: 'pending' }],
  events: [{ id: `event-${index}`, action: 'submission_received', created_at: '2026-01-18T10:00:00Z', details: {} }],
}));

async function mockDisclosureCases(page: Page, withBase = true) {
  if (withBase) await mockApi(page, true);
  await page.route('**/api/ip/disclosures', route => route.fulfill({ json: { disclosures: disclosureCases.map(item => item.disclosure) } }));
  await page.route('**/api/ip/disclosures/*/workspace', route => {
    const id = new URL(route.request().url()).pathname.split('/').at(-2);
    return route.fulfill({ json: { workspace: disclosureCases.find(item => item.disclosure.id === id) } });
  });
  await page.route('**/api/ip/disclosures/*/files', route => route.fulfill({ json: { files: [] } }));
}

test('disclosure records search, filter, paginate, and offer the correct next action', async ({ page }) => {
  await mockDisclosureCases(page);
  await page.goto('/#/dashboard/disclosures');
  const records = page.getByRole('region', { name: 'Your disclosure records' });
  await expect(records).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole('complementary').locator('[aria-current="page"]')).toHaveCount(1);
  await expect(page.getByRole('complementary').getByRole('button', { name: 'Overview', exact: true })).not.toHaveAttribute('aria-current', 'page');
  await expect(records.getByRole('article')).toHaveCount(6);
  await records.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(records.getByRole('article')).toHaveCount(1);
  await expect(records.getByText('Disclosure research 7', { exact: true })).toBeVisible();
  await records.getByRole('button', { name: /Drafts 1/ }).click();
  await expect(records.getByRole('article')).toHaveCount(1);
  await records.getByRole('button', { name: /Disclosure research 2/ }).click();
  await expect(records.getByRole('link', { name: 'Continue draft' })).toHaveAttribute('href', '#/dashboard/disclosures/disclosure-1/questions');
  await expect(records.getByLabel('Upload requested document')).toHaveCount(0);
  await records.getByLabel('Search disclosures', { exact: true }).fill('missing title');
  await expect(records.getByRole('heading', { name: 'No disclosures match your filters' })).toBeVisible();
  await records.getByRole('button', { name: 'Clear search and filters' }).click();
  await expect(records.getByRole('article')).toHaveCount(6);
  await records.getByRole('button', { name: /Needs attention 1/ }).click();
  await records.getByRole('button', { name: /Rapid malaria diagnostics/ }).click();
  await expect(records.getByRole('region', { name: 'Requested documents', exact: true })).toBeVisible();
  await expect(records.getByLabel('Upload requested document')).toBeEnabled();
  await expect(records.getByRole('link', { name: 'Update answers and resubmit' })).toHaveAttribute('href', '#/dashboard/disclosures/disclosure-0/questions');
});

test('disclosure detail fits mobile, tablet, and desktop and supports keyboard and dark mode', async ({ page }, testInfo) => {
  await mockDisclosureCases(page);
  await page.goto('/#/dashboard/disclosures');
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    const record = page.getByRole('button', { name: /Rapid malaria diagnostics/ });
    await expect(record).toBeVisible();
    if (await record.getAttribute('aria-expanded') !== 'true') { await record.focus(); await page.keyboard.press('Enter'); }
    const upload = page.getByLabel('Upload requested document');
    await expect(upload).toBeVisible();
    expect((await upload.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const evidence = page.locator('summary').filter({ hasText: 'Evidence files and links' });
    await evidence.focus();
    if (await evidence.locator('..').getAttribute('open') === null) await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'A-very-long-supporting-evidence-document-filename-for-mobile-layout.pdf' })).toBeDisabled();
    const workspace = page.getByRole('region', { name: 'Workspace content' });
    expect(await workspace.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await workspace.evaluate(element => { element.scrollTop = 0; });
    if (width === 375 || width === 1440) await page.screenshot({ path: testInfo.outputPath(`disclosures-${width}.png`) });
  }
  await page.setViewportSize({ width: 375, height: 812 });
  for (const dark of [false, true]) {
    if (dark) await page.getByRole('button', { name: 'Toggle light and dark theme' }).click();
    for (const target of [page.getByLabel('Search disclosures', { exact: true }), page.getByLabel('Upload requested document')]) {
      await target.scrollIntoViewIfNeeded();
      const audit = await new AxeBuilder({ page }).include('[aria-label="Workspace content"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
      expect(audit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(audit.violations, null, 2)).toEqual([]);
    }
  }
});

test('disclosure failures are retryable and partially loaded records are identified', async ({ page }) => {
  await mockDisclosureCases(page);
  await page.route('**/api/ip/disclosures', route => route.fulfill({ status: 503, json: { error: 'Disclosure service unavailable' } }));
  await page.goto('/#/dashboard/disclosures');
  await expect(page.getByRole('heading', { name: 'Disclosure records unavailable' })).toBeVisible();
  await page.route('**/api/ip/disclosures', route => route.fulfill({ json: { disclosures: disclosureCases.map(item => item.disclosure) } }));
  await page.route('**/api/ip/disclosures/disclosure-0/workspace', route => route.fulfill({ status: 503, json: { error: 'Unavailable case' } }));
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByText('1 disclosure record could not be loaded. Retry to see the complete list.')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(6);
  await page.route('**/api/ip/disclosures/disclosure-0/workspace', route => route.fulfill({ json: { workspace: disclosureCases[0] } }));
  await page.getByRole('button', { name: 'Retry disclosure records' }).click();
  await expect(page.getByRole('button', { name: /Needs attention 1/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry disclosure records' })).toHaveCount(0);
  await page.route('**/api/ip/disclosures', route => route.fulfill({ json: { disclosures: [] } }));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Start your first disclosure' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create project disclosure', exact: true })).toBeVisible();
});

test('requested evidence upload keeps the existing API contract and refreshes the case', async ({ page }) => {
  await mockDisclosureCases(page);
  let uploaded = false;
  await page.route('**/api/storage/upload', route => route.fulfill({ json: { path: 'evidence.txt' } }));
  await page.route('**/api/ip/disclosures/disclosure-0/files', route => {
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toMatchObject({ objectKey: 'projects/evidence.txt', originalName: 'evidence.txt', mimeType: 'text/plain' });
      uploaded = true;
      return route.fulfill({ json: { file: { id: 'uploaded-file' } } });
    }
    return route.fulfill({ json: { files: uploaded ? [{ id: 'uploaded-file', original_name: 'evidence.txt', scan_status: 'pending' }] : [] } });
  });
  await page.route('**/api/ip/disclosures/disclosure-0/workspace', route => {
    const item = disclosureCases[0];
    return route.fulfill({ json: { workspace: { ...item, disclosure: { ...item.disclosure, requested_documents: uploaded ? [] : item.disclosure.requested_documents } } } });
  });
  await page.goto('/#/dashboard/disclosures');
  await page.getByRole('button', { name: /Rapid malaria diagnostics/ }).click();
  await page.getByLabel('Upload requested document').setInputFiles({ name: 'evidence.txt', mimeType: 'text/plain', buffer: Buffer.from('Supporting laboratory validation results.') });
  await expect(page.getByRole('region', { name: 'Requested documents', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Update answers and resubmit' })).toBeVisible();
  expect(uploaded).toBe(true);
});

const matchProjects = Array.from({ length: 6 }, (_, index) => ({
  id: `matched-project-${index}`, title: index === 0 ? 'Rapid diagnostics research with a deliberately long project title for mobile screens' : `Matched research ${index + 1}`,
  description: 'A university project for laboratory validation and diagnostic collaboration.', research_area: 'Diagnostics', status: 'Prototype Development', owner_id: reviewerId, owner_name: 'Research lead',
  ...(index === 0 ? { similarity: 0.91 } : {}),
}));
const matchProfiles = [
  { id: reviewerId, name: 'Research colleague with a long academic display name', role: 'Researcher', semantic_summary: 'Diagnostics and laboratory validation expertise.', similarity: 0.85 },
];

async function mockMatches(page: Page, partner = false, withBase = true) {
  if (withBase) await mockApi(page, true);
  const me = { ...profile, role: partner ? 'Industry/Partner' : 'Researcher', embedding: Array(768).fill(0.1) };
  await page.route('**/api/profile/me', route => route.fulfill({ json: { profile: me } }));
  await page.route('**/api/matches', route => route.fulfill({ json: { profiles: matchProfiles, projects: matchProjects } }));
  await page.route('**/api/ai-match', route => {
    const body = route.request().postDataJSON();
    return route.fulfill({ json: { rankings: [{ id: body.candidateMatches[0].id, score: 91, reasoning: 'Shared laboratory validation experience and research interests.', alignment_label: 'Research alignment' }] } });
  });
  const owner = partner ? userId : reviewerId;
  const challenge = { id: 'challenge-0', title: 'Industry diagnostic challenge with a long title for narrow devices', summary: 'Develop and validate accessible diagnostic technology.', description: 'Pilot the approach with laboratory validation and evidence collection.', category: 'Diagnostics', required_skills: ['Assay design', 'Validation'], collaboration_type: 'Joint R&D', budget_range: 'GH₵ 30,000–60,000', location: 'Accra, Ghana', status: 'Open', partner_id: owner };
  let rows = Array.from({ length: 6 }, (_, index) => ({
    id: `challenge-match-${index}`, challenge_id: challenge.id, candidate_user_id: index === 5 ? '33333333-3333-4333-8333-333333333333' : reviewerId, partner_user_id: owner,
    candidate_role: index === 5 ? 'student' : 'researcher', total_score: 88 - index, domain_score: 90,
    matched_skills: ['Assay design'], missing_skills: ['Validation'], match_reasons: ['Your assay design experience aligns with the partner’s diagnostic needs.'], recommended_role: 'Research collaborator', status: 'recommended',
    industry_challenges: { ...challenge, title: index === 0 ? challenge.title : `Industry challenge ${index + 1}` },
  }));
  await page.route('**/rest/v1/industry_challenges*', route => route.fulfill({ json: [challenge] }));
  await page.route('**/rest/v1/profiles*', route => route.fulfill({ json: [
    { id: owner, name: 'Partner representative', company: 'Diagnostics partner', role: 'Industry/Partner' },
    { id: reviewerId, name: 'Academic colleague with a long display name for mobile screens', role: 'Researcher', department: 'Health sciences', bio: 'Diagnostic research and validation.', ai_profile: { skills: { technical_skills: ['Assay design'] } } },
    { id: '33333333-3333-4333-8333-333333333333', name: 'Student collaborator', role: 'Student', department: 'Health sciences', ai_profile: {} },
  ] }));
  await page.route('**/rest/v1/challenge_matches*', async route => {
    if (route.request().method() === 'PATCH') {
      const url = new URL(route.request().url());
      const id = url.searchParams.get('id')?.replace('eq.', '');
      const body = route.request().postDataJSON();
      rows = rows.map(row => row.id === id ? { ...row, status: body.status } : row);
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: rows });
  });
}

test('matches search, saved/dismissed filters, and proposals keep the existing message contract', async ({ page }) => {
  await mockMatches(page);
  await page.goto('/#/dashboard/matches');
  await expect(page.getByRole('heading', { name: 'Recommended challenges' })).toBeVisible({ timeout: 20000 });
  await page.getByLabel('Search challenge matches', { exact: true }).fill('long title');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByLabel('Match status', { exact: true }).selectOption('saved');
  await expect(page.getByRole('heading', { name: /Industry diagnostic challenge/ })).toBeVisible();
  await page.getByRole('button', { name: /Dismiss Industry diagnostic challenge/ }).click();
  await expect(page.getByRole('heading', { name: 'No challenges match these filters' })).toBeVisible();
  await page.getByLabel('Match status', { exact: true }).selectOption('dismissed');
  await page.getByRole('button', { name: 'Submit Proposal', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Submit challenge proposal' });
  await dialog.getByLabel('Message', { exact: true }).fill('I can support the validation pilot.');
  const request = page.waitForRequest(request => request.url().endsWith('/api/eois') && request.method() === 'POST');
  await dialog.getByRole('button', { name: 'Send proposal', exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({ projectId: null, recipientId: reviewerId, metric: 'requests', message: expect.stringContaining('[INDUSTRY_CHALLENGE_PROPOSAL]') });
  await expect(dialog).not.toBeVisible();
});

test('project and people matches support search and preserve edited proposals after errors', async ({ page }) => {
  await mockMatches(page);
  await page.goto('/#/dashboard/matches');
  await page.getByRole('button', { name: 'Projects & People', exact: true }).click();
  const projects = page.getByRole('region', { name: 'Project matches', exact: true });
  await expect(projects.getByRole('article')).toHaveCount(4, { timeout: 20000 });
  await expect(projects.getByRole('article').filter({ hasText: 'Matched research 2' }).locator('[aria-label$="match score"]')).toHaveCount(0);
  await projects.getByRole('button', { name: 'View all 6 projects' }).click();
  await expect(projects.getByRole('article')).toHaveCount(6);
  await page.getByLabel('Search projects and people', { exact: true }).fill('long');
  await expect(projects.getByRole('article')).toHaveCount(1);
  await projects.getByRole('button', { name: 'Express interest', exact: true }).click();
  await page.route('**/api/eois', route => route.fulfill({ status: 503, json: { error: 'Message delivery unavailable' } }));
  const dialog = page.getByRole('dialog', { name: 'Express interest' });
  await dialog.getByLabel('Subject', { exact: true }).fill('Discuss diagnostic validation');
  await dialog.getByLabel('Message', { exact: true }).fill('Please keep this draft after a failed send.');
  await dialog.getByRole('button', { name: 'Send proposal' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Message delivery unavailable');
  await expect(dialog.getByLabel('Message', { exact: true })).toHaveValue('Please keep this draft after a failed send.');
  await page.keyboard.press('Escape');
  await expect(projects.getByRole('button', { name: 'Express interest', exact: true })).toBeFocused();
  await page.getByRole('region', { name: 'Suggested collaborators', exact: true }).getByRole('button', { name: 'Propose collaboration' }).click();
  const collaboration = page.getByRole('dialog', { name: 'Collaboration proposal' });
  await collaboration.getByLabel('Message', { exact: true }).fill('A carefully edited collaboration message.');
  await collaboration.getByLabel('Custom topic', { exact: true }).fill('Validation pilot');
  await expect(collaboration.getByLabel('Message', { exact: true })).toHaveValue('A carefully edited collaboration message.');
});

test('matches and proposal dialogs fit narrow and short screens with accessible light and dark states', async ({ page }, testInfo) => {
  await mockMatches(page);
  await page.goto('/#/dashboard/matches');
  await expect(page.getByRole('heading', { name: 'Recommended challenges' })).toBeVisible({ timeout: 20000 });
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await page.getByRole('button', { name: 'Challenges', exact: true }).click();
    const workspace = page.getByRole('region', { name: 'Workspace content' });
    expect(await workspace.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    if (width === 375 || width === 1440) await page.screenshot({ path: testInfo.outputPath(`matches-${width}.png`) });
    await page.getByRole('button', { name: 'Projects & People', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Project matches', exact: true })).toBeVisible();
    expect(await workspace.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 375, height: 480 });
  await page.getByRole('region', { name: 'Project matches', exact: true }).getByRole('button', { name: 'Express interest' }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Send proposal' })).toBeInViewport();
  for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true); }
  const modalAudit = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(modalAudit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(modalAudit.violations, null, 2)).toEqual([]);
  await page.keyboard.press('Escape');
  for (const dark of [false, true]) {
    if (dark) await page.getByRole('button', { name: 'Toggle light and dark theme' }).click();
    for (const tab of ['Projects & People', 'Challenges']) {
      await page.getByRole('button', { name: tab, exact: true }).click();
      if (tab === 'Challenges') {
        const details = page.getByRole('button', { name: 'View details', exact: true }).first();
        if (await details.count()) await details.click();
        await expect(page.getByText('Not available', { exact: true }).first()).toBeVisible();
      }
      const audit = await new AxeBuilder({ page }).include('[aria-label="Workspace content"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
      expect(audit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(audit.violations, null, 2)).toEqual([]);
    }
  }
  await page.getByRole('button', { name: 'Submit Proposal', exact: true }).first().click();
  const darkModalAudit = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(darkModalAudit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(darkModalAudit.violations, null, 2)).toEqual([]);
});

test('partner talent filters and invitation actions remain usable on mobile', async ({ page }) => {
  await mockMatches(page, true);
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/#/dashboard/matches');
  await expect(page.getByRole('heading', { name: 'Challenge talent finder' })).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Students', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Student collaborator' })).toBeVisible();
  await page.getByRole('button', { name: 'Invite To Apply', exact: true }).click();
  await expect(page.getByText('Invite Sent', { exact: true })).toBeVisible();
  await page.getByLabel('Match status', { exact: true }).selectOption('invited');
  await expect(page.getByRole('heading', { name: 'Student collaborator' })).toBeVisible();
  expect(await page.getByRole('region', { name: 'Workspace content' }).evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.getByRole('button', { name: 'Post a challenge', exact: true }).click();
  await expect(page.getByLabel('Challenge title', { exact: true })).toBeVisible();
  const audit = await new AxeBuilder({ page }).include('[aria-label="Workspace content"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(audit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(audit.violations, null, 2)).toEqual([]);
});

test('matching failures show retry controls instead of empty recommendations', async ({ page }) => {
  await mockMatches(page);
  await page.route('**/rest/v1/industry_challenges*', route => route.fulfill({ status: 503, json: { message: 'Unavailable', code: '503' } }));
  await page.route('**/api/matches', route => route.fulfill({ status: 503, json: { error: 'Unavailable' } }));
  await page.goto('/#/dashboard/matches');
  await expect(page.getByRole('button', { name: 'Retry challenge matches' })).toBeVisible({ timeout: 20000 });
  await page.route('**/rest/v1/industry_challenges*', route => route.fulfill({ json: [] }));
  await page.getByRole('button', { name: 'Retry challenge matches' }).click();
  await expect(page.getByRole('heading', { name: 'Recommended challenges' })).toBeVisible();
  await page.getByRole('button', { name: 'Projects & People', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry matches' })).toBeVisible();
  await page.route('**/api/matches', route => route.fulfill({ json: { projects: [], profiles: [] } }));
  await page.getByRole('button', { name: 'Retry matches' }).click();
  await expect(page.getByRole('heading', { name: 'No project matches yet' })).toBeVisible();
  await page.route('**/api/profile/me', route => route.fulfill({ json: { profile: { ...profile, embedding: null } } }));
  await page.reload();
  await page.getByRole('button', { name: 'Projects & People', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Complete your matching profile' })).toBeVisible();
});

const mailMessages = Array.from({ length: 25 }, (_, index) => ({
  id: `mail-${index}`, project_id: `mail-project-${index}`, disclosure_id: `mail-disclosure-${index}`,
  sender_id: reviewerId, recipient_id: userId, user_name: `Research colleague ${index + 1}`, read: false,
  message: `Subject: ${index === 24 ? 'Laboratory validation results and a deliberately long subject for narrow devices' : `Research conversation ${index + 1}`}\n\nPlease review the laboratory evidence for project ${index + 1}.`,
  created_at: `2026-02-${String(index + 1).padStart(2, '0')}T10:00:00Z`, projects: { title: `Research project ${index + 1}` },
}));

async function mockMailbox(page: Page, many = false, withBase = true) {
  if (withBase) await mockApi(page, true);
  let messages: any[] = many ? [...mailMessages] : [...conversation, {
    id: 'other-message', project_id: 'project-2', disclosure_id: 'case-2', sender_id: reviewerId, recipient_id: userId,
    user_name: 'Reviewer', message: 'Subject: A separate research conversation\n\nPlease check the pilot schedule.', read: false, created_at: '2026-01-02T10:00:00Z', projects: { title: 'Pilot project' },
  }];
  await page.route('**/api/eois/conversations', route => route.fulfill({ json: { eois: messages } }));
  await page.route('**/api/eois/read-thread', route => {
    const input = route.request().postDataJSON();
    messages = messages.map(message => message.project_id === input.projectId && message.sender_id === input.partnerId && message.recipient_id === userId ? { ...message, read: true } : message);
    return route.fulfill({ json: { success: true } });
  });
  await page.route('**/api/eois', route => {
    const input = route.request().postDataJSON();
    messages = [{ id: `sent-${messages.length}`, sender_id: userId, recipient_id: input.recipientId, user_name: profile.name, project_id: input.projectId, disclosure_id: input.disclosureId, message: input.message, read: false, created_at: '2026-03-01T10:00:00Z', projects: messages.find(message => message.project_id === input.projectId)?.projects || null }, ...messages];
    return route.fulfill({ json: { eoi: { id: 'sent' } } });
  });
  await page.route('**/rest/v1/public_directory*', route => route.fulfill({ json: [{ id: reviewerId, name: 'Research Partner', role: 'Researcher' }] }));
}

test('mailbox inbox rows support pagination, stars, selection, unread filtering, and reading navigation', async ({ page }) => {
  await mockMailbox(page, true);
  await page.goto('/#/dashboard/messages');
  const inbox = page.getByRole('list', { name: 'Conversations', exact: true });
  await expect(inbox.getByRole('button', { name: /^Open conversation:/ })).toHaveCount(20, { timeout: 20000 });
  await page.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(inbox.getByRole('button', { name: /^Open conversation:/ })).toHaveCount(5);
  await page.getByRole('button', { name: 'Previous page', exact: true }).click();
  await page.getByRole('button', { name: 'Star conversation: Research conversation 24', exact: true }).click();
  const folders = page.getByRole('navigation', { name: 'Mail folders', exact: true });
  await folders.getByRole('button', { name: /^Starred/ }).click();
  await expect(inbox.getByRole('button', { name: /^Open conversation:/ })).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Unstar conversation: Research conversation 24', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await folders.getByRole('button', { name: /^Inbox/ }).click();
  await page.getByRole('button', { name: 'Unread only', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Select conversation: Research conversation 24', exact: true }).check();
  await page.getByRole('button', { name: 'Mark selected as read', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open conversation: Research conversation 24', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Unread only', exact: true }).click();
  await page.getByLabel('Search messages', { exact: true }).fill('Research conversation 24');
  await page.getByRole('button', { name: 'Open conversation: Research conversation 24', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Research conversation 24', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to inbox', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open conversation: Research conversation 24', exact: true })).toBeFocused();
});

test('mailbox keeps separate reply drafts across navigation and reload, and preserves disclosure context on send', async ({ page }) => {
  await mockMailbox(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/dashboard/messages');
  await expect(page.getByRole('button', { name: 'Messages and notifications', exact: true })).toContainText('2');
  await page.getByRole('button', { name: 'Open conversation: Evidence project', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Messages and notifications', exact: true })).toContainText('1');
  await page.getByLabel('Reply message', { exact: true }).fill('My evidence reply draft.');
  await page.getByRole('button', { name: 'Back to inbox', exact: true }).click();
  await page.getByRole('button', { name: 'Open conversation: A separate research conversation', exact: true }).click();
  await page.getByLabel('Reply message', { exact: true }).fill('My separate pilot reply draft.');
  await page.reload();
  const folders = page.getByRole('navigation', { name: 'Mail folders', exact: true });
  await folders.getByRole('button', { name: /^Drafts/ }).click();
  await expect(page.getByRole('list', { name: 'Saved drafts', exact: true }).getByRole('button')).toHaveCount(2);
  await page.getByRole('list', { name: 'Saved drafts', exact: true }).getByRole('button', { name: /Evidence project/ }).click();
  await expect(page.getByLabel('Reply message', { exact: true })).toHaveValue('My evidence reply draft.');
  const fail = (route: any) => route.fulfill({ status: 503, json: { error: 'Delivery temporarily unavailable' } });
  await page.route('**/api/eois', fail);
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Delivery temporarily unavailable' })).toBeVisible();
  await expect(page.getByLabel('Reply message', { exact: true })).toHaveValue('My evidence reply draft.');
  await page.unroute('**/api/eois', fail);
  const request = page.waitForRequest(request => request.url().endsWith('/api/eois') && request.method() === 'POST');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({ projectId: 'project-1', disclosureId: 'case-1', recipientId: reviewerId, message: 'My evidence reply draft.' });
  await expect(page.getByLabel('Reply message', { exact: true })).toHaveValue('');
  await folders.getByRole('button', { name: /^Drafts/ }).click();
  await expect(page.getByRole('list', { name: 'Saved drafts', exact: true }).getByRole('button')).toHaveCount(1);
  await page.getByRole('list', { name: 'Saved drafts', exact: true }).getByRole('button').click();
  await expect(page.getByLabel('Reply message', { exact: true })).toHaveValue('My separate pilot reply draft.');
});

test('mailbox compose supports recipient keyboard selection, saved drafts, minimizing, and sending', async ({ page }) => {
  await mockMailbox(page);
  await page.setViewportSize({ width: 375, height: 480 });
  await page.goto('/#/dashboard/messages');
  await page.getByRole('button', { name: 'Compose', exact: true }).click();
  let dialog = page.getByRole('dialog', { name: 'New message', exact: true });
  await dialog.getByLabel('Find a recipient', { exact: true }).fill('Research');
  await expect(dialog.getByRole('button', { name: 'Research Partner Researcher', exact: true })).toBeVisible();
  await dialog.getByLabel('Find a recipient', { exact: true }).press('ArrowDown');
  await page.keyboard.press('Enter');
  await dialog.getByLabel('Subject (optional)', { exact: true }).fill('A new research discussion');
  await dialog.getByLabel('Message', { exact: true }).fill('I would like to discuss the validation project.');
  await expect(dialog.getByRole('button', { name: 'Send message', exact: true })).toBeInViewport();
  await dialog.getByRole('button', { name: 'Minimize message', exact: true }).click();
  await page.getByRole('button', { name: 'Restore message draft', exact: true }).click();
  await expect(dialog.getByLabel('Message', { exact: true })).toHaveValue('I would like to discuss the validation project.');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await page.getByRole('navigation', { name: 'Mail folders', exact: true }).getByRole('button', { name: /^Drafts/ }).click();
  await page.getByRole('list', { name: 'Saved drafts', exact: true }).getByRole('button', { name: /A new research discussion/ }).click();
  dialog = page.getByRole('dialog', { name: 'New message', exact: true });
  await expect(dialog.getByLabel('Message', { exact: true })).toHaveValue('I would like to discuss the validation project.');
  const request = page.waitForRequest(request => request.url().endsWith('/api/eois') && request.method() === 'POST');
  await dialog.getByRole('button', { name: 'Send message', exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({ projectId: null, recipientId: reviewerId, message: 'Subject: A new research discussion\n\nI would like to discuss the validation project.' });
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'No saved drafts', exact: true })).toBeVisible();
});

test('mailbox Gmail-style list, reading view, and compose fit devices and pass light/dark accessibility', async ({ page }, testInfo) => {
  await mockMailbox(page, true);
  await page.goto('/#/dashboard/messages');
  await expect(page.getByRole('list', { name: 'Conversations', exact: true })).toBeVisible({ timeout: 20000 });
  const subject = 'Laboratory validation results and a deliberately long subject for narrow devices';
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    const workspace = page.getByRole('region', { name: 'Workspace content' });
    expect(await workspace.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    if (width === 375 || width === 1440) await page.screenshot({ path: testInfo.outputPath(`mail-inbox-${width}.png`) });
    await page.getByRole('button', { name: `Open conversation: ${subject}`, exact: true }).click();
    await expect(page.getByRole('heading', { name: subject, exact: true })).toBeVisible();
    expect(await workspace.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    if (width === 1440) await page.screenshot({ path: testInfo.outputPath('mail-reading-1440.png') });
    await page.getByRole('button', { name: 'Back to inbox', exact: true }).click();
  }
  await page.setViewportSize({ width: 375, height: 812 });
  for (const dark of [false, true]) {
    if (dark) await page.getByRole('button', { name: 'Toggle light and dark theme' }).click();
    const inboxAudit = await new AxeBuilder({ page }).include('[aria-label="Mailbox"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(inboxAudit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(inboxAudit.violations, null, 2)).toEqual([]);
    await page.getByRole('button', { name: `Open conversation: ${subject}`, exact: true }).click();
    await page.getByLabel('Reply message', { exact: true }).fill('A saved reply.');
    const readingAudit = await new AxeBuilder({ page }).include('[aria-label="Mailbox"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(readingAudit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(readingAudit.violations, null, 2)).toEqual([]);
    await page.getByRole('button', { name: 'Back to inbox', exact: true }).click();
    await page.getByRole('button', { name: 'Compose', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'New message', exact: true });
    for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true); }
    const composeAudit = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(composeAudit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(composeAudit.violations, null, 2)).toEqual([]);
    await page.keyboard.press('Escape');
  }
});

test('mailbox loading failures are retryable without presenting a failed load as an empty inbox', async ({ page }) => {
  await mockMailbox(page);
  const fail = (route: any) => route.fulfill({ status: 503, json: { error: 'Mailbox unavailable' } });
  await page.route('**/api/eois/conversations', fail);
  await page.goto('/#/dashboard/messages');
  await expect(page.getByRole('alert')).toContainText('Mailbox unavailable');
  await expect(page.getByRole('heading', { name: 'Your inbox is empty', exact: true })).toHaveCount(0);
  await page.unroute('**/api/eois/conversations', fail);
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open conversation: Evidence project', exact: true })).toBeVisible();
});

test('dashboard navigation fits phones, resets page position, and keeps tablet actions clear of the bottom bar', async ({ page }) => {
  await mockDisclosureCases(page);
  await page.goto('/#/dashboard/disclosures');
  await expect(page.getByRole('region', { name: 'Your disclosure records' })).toBeVisible();
  for (const width of [320, 375, 768]) {
    await page.setViewportSize({ width, height: 812 });
    const nav = page.getByRole('navigation', { name: 'Dashboard navigation', exact: true });
    const buttons = nav.getByRole('button');
    await expect(buttons).toHaveCount(5);
    expect(await nav.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    for (const button of await buttons.all()) {
      await expect(button).toBeInViewport();
      const bounds = (await button.boundingBox())!;
      expect(bounds.width).toBeGreaterThanOrEqual(44);
      expect(bounds.height).toBeGreaterThanOrEqual(44);
    }
    const workspace = page.getByRole('region', { name: 'Workspace content' });
    await workspace.evaluate(element => { element.scrollTop = element.scrollHeight; });
    const next = (await page.getByRole('navigation', { name: 'Disclosure pages' }).getByRole('button', { name: 'Next', exact: true }).boundingBox())!;
    expect(next.y + next.height).toBeLessThanOrEqual((await nav.boundingBox())!.y);
  }
  await page.getByRole('navigation', { name: 'Dashboard navigation', exact: true }).getByRole('button', { name: 'Profile', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Profile & identity', exact: true })).toBeVisible();
  await expect(page).toHaveTitle('Profile | UG Virtual Industry Hub');
  expect(await page.getByRole('region', { name: 'Workspace content' }).evaluate(element => element.scrollTop)).toBe(0);
  await page.goBack();
  await expect(page.getByRole('navigation', { name: 'Dashboard navigation', exact: true }).locator('[aria-current="page"]')).toHaveCount(1);
  await expect(page.getByRole('navigation', { name: 'Dashboard navigation', exact: true }).getByRole('button', { name: 'Disclosure', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('overview request handoff opens the right case across pagination and retains reviewer context in Messages', async ({ page }) => {
  await mockMailbox(page);
  await mockDisclosureCases(page, false);
  const late = { ...disclosureCases[0], disclosure: { ...disclosureCases[0].disclosure, id: 'late-case', project_id: 'late-project', updated_at: '2025-01-01T10:00:00Z' }, project: { ...disclosureCases[0].project, id: 'late-project', title: 'Older disclosure requiring supporting evidence' } };
  const cases = [...disclosureCases, late];
  await page.route('**/api/ip/disclosures', route => route.fulfill({ json: { disclosures: cases.map(item => item.disclosure) } }));
  await page.route('**/api/ip/disclosures/*/workspace', route => route.fulfill({ json: { workspace: cases.find(item => item.disclosure.id === new URL(route.request().url()).pathname.split('/').at(-2)) } }));
  await page.route('**/api/projects/mine', route => route.fulfill({ json: { projects: [{ ...overviewProjects[2], id: 'late-project', title: late.project.title }] } }));
  await page.route('**/api/eois/conversations', route => route.fulfill({ json: { eois: [
    { ...conversation[1], id: 'wrong-reviewer', project_id: 'late-project', disclosure_id: 'late-case', sender_id: '33333333-3333-4333-8333-333333333333', user_name: 'Another reviewer', message: 'Subject: A different reviewer\n\nUnrelated context.', created_at: '2027-01-01T10:00:00Z' },
    { ...conversation[1], id: 'correct-reviewer', project_id: 'late-project', disclosure_id: 'late-case', message: 'Subject: Evidence follow-up\n\nPlease provide the laboratory report.' },
  ] } }));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/dashboard/overview');
  await page.getByRole('link', { name: 'Open file requests', exact: true }).click();
  await expect(page).toHaveURL(/dashboard\/disclosures\?project=late-project&section=requests$/);
  await expect(page.getByRole('region', { name: 'Requested documents', exact: true })).toBeVisible();
  await expect(page.getByText('Page 2 of 2', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Open Messages', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Evidence follow-up', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/project=late-project&recipient=22222222-2222-4222-8222-222222222222&disclosure=late-case$/);
  await page.getByLabel('Reply message', { exact: true }).fill('Here is my disclosure follow-up.');
  const request = page.waitForRequest(request => request.url().endsWith('/api/eois') && request.method() === 'POST');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({ projectId: 'late-project', disclosureId: 'late-case', recipientId: reviewerId });
  await page.goBack();
  await expect(page.getByRole('region', { name: 'Requested documents', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Requested documents', exact: true })).toBeVisible();
});

test('draft-question navigation keeps the current workspace when unsaved navigation is blocked', async ({ page }) => {
  await mockDisclosureCases(page);
  await page.route('**/api/ip/disclosures/disclosure-1', route => route.fulfill({ json: { disclosure: { ...disclosureCases[1].disclosure, answers: {} } } }));
  await page.goto('/#/dashboard/disclosures?disclosure=disclosure-1');
  await page.getByRole('link', { name: 'Continue draft', exact: true }).click();
  await expect(page).toHaveTitle('Disclosure questions | UG Virtual Industry Hub');
  await page.getByRole('button', { name: /^Yes$/i }).click();
  await expect(page.getByText('You have unsaved answers.', { exact: false })).toBeVisible();
  await page.getByRole('navigation', { name: 'Dashboard navigation', exact: true }).getByRole('button', { name: 'Matches', exact: true }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'Keep editing', exact: true }).click();
  await expect(page).toHaveURL(/dashboard\/disclosures\/disclosure-1\/questions$/);
  await expect(page.getByRole('heading', { name: 'IP questions & route', exact: true })).toBeVisible();
  await page.getByRole('navigation', { name: 'Dashboard navigation', exact: true }).getByRole('button', { name: 'Overview', exact: true }).click();
  await page.getByRole('button', { name: 'Discard and leave', exact: true }).click();
  await expect(page).toHaveURL(/dashboard\/overview$/);
});

test('match chat handoffs survive reload and can open a new addressed draft for a partner', async ({ page }) => {
  await mockMailbox(page);
  await mockMatches(page, false, false);
  await page.goto('/#/dashboard/matches');
  await page.getByRole('button', { name: 'Projects & People', exact: true }).click();
  await page.getByRole('region', { name: 'Suggested collaborators', exact: true }).getByRole('button', { name: 'Chat', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`dashboard/messages\\?recipient=${reviewerId}$`));
  await expect(page.getByRole('heading', { name: 'A separate research conversation', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'A separate research conversation', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to inbox', exact: true }).click();
  await expect(page).toHaveURL(/dashboard\/messages$/);

  await mockMatches(page, true, false);
  const student = '33333333-3333-4333-8333-333333333333';
  await page.route(`**/api/profile/${student}`, route => route.fulfill({ json: { profile: { id: student, name: 'Student collaborator', role: 'Student' } } }));
  await page.goto('/#/dashboard/matches');
  await page.reload();
  await page.getByRole('button', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Chat', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'New message', exact: true })).toContainText('Student collaborator');
  await expect(page).toHaveURL(/dashboard\/messages$/);
});

test('profile fields and dialogs stay accessible and keyboard-operable across devices', async ({ page }) => {
  await mockApi(page, true);
  await page.goto('/#/dashboard/profile');
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await expect(page.getByLabel('Full Name / Display Name', { exact: true })).toBeVisible();
    if (width < 640) expect(await page.getByLabel('Full Name / Display Name', { exact: true }).evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(16);
    const workspace = page.getByRole('region', { name: 'Workspace content' });
    expect(await workspace.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 375, height: 640 });
  const edit = page.getByRole('button', { name: 'Edit Profile', exact: true });
  await edit.click();
  const dialog = page.getByRole('dialog', { name: 'Edit Profile Info', exact: true });
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true); }
  await page.keyboard.press('Escape');
  await expect(edit).toBeFocused();
  await page.getByRole('button', { name: 'Reset Password', exact: true }).click();
  await expect(page.getByLabel('New password', { exact: true })).toBeVisible();
  for (const dark of [false, true]) {
    if (dark) await page.getByRole('button', { name: 'Toggle light and dark theme' }).click();
    const audit = await new AxeBuilder({ page }).include('[aria-label="Workspace content"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(audit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(audit.violations, null, 2)).toEqual([]);
  }
});

test('shared overview headers and metrics fit student, investor, and industry partner workspaces', async ({ page }) => {
  await mockApi(page, true);
  for (const role of ['Student', 'Investor', 'Industry/Partner']) {
    await page.route('**/api/profile/me', route => route.fulfill({ json: { profile: { ...profile, role } } }));
    await page.goto('/#/dashboard/overview');
    await page.reload();
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 812 });
      await expect(page.getByRole('heading', { name: 'Test researcher', exact: true })).toBeVisible();
      const workspace = page.getByRole('region', { name: 'Workspace content' });
      expect(await workspace.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      const primary = page.getByRole('button', { name: /Explore research|Post.*challenge/i }).first();
      await primary.scrollIntoViewIfNeeded();
      expect((await primary.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      const nav = page.getByRole('navigation', { name: 'Dashboard navigation', exact: true });
      await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    }
  }
});

test('visitor language selection is in the footer and persists without a header selector', async ({ page }) => {
  await mockApi(page);
  await page.goto('/#/projects');
  const footer = page.getByRole('contentinfo');
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await expect(page.getByRole('navigation').getByRole('combobox', { name: 'Language', exact: true })).toHaveCount(0);
    const language = footer.getByRole('combobox', { name: 'Language', exact: true });
    await language.scrollIntoViewIfNeeded();
    await expect(language).toBeVisible();
    expect((await language.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await footer.getByRole('combobox', { name: 'Language', exact: true }).selectOption('fr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(footer.getByRole('combobox', { name: 'Langue', exact: true })).toHaveValue('fr');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(footer.getByRole('combobox', { name: 'Langue', exact: true })).toHaveValue('fr');
});

test('profile preferences apply language and appearance immediately and preserve saved values', async ({ page }) => {
  await mockApi(page, true);
  const updates: string[] = [];
  page.on('request', request => { if (request.url().endsWith('/api/profile/update')) updates.push(request.url()); });
  await page.goto('/#/dashboard/profile');
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    const preferences = page.getByRole('region', { name: 'Preferences', exact: true });
    await expect(preferences).toBeVisible();
    for (const control of await preferences.getByRole('combobox').all()) expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.getByRole('region', { name: 'Workspace content' }).evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByLabel('Full Name / Display Name', { exact: true }).fill('Unsaved profile edit');
  await page.getByRole('region', { name: 'Preferences', exact: true }).getByRole('combobox', { name: 'Language', exact: true }).selectOption('fr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByLabel('Full Name / Display Name', { exact: true })).toHaveValue('Unsaved profile edit');
  await page.getByRole('combobox', { name: 'Apparence', exact: true }).selectOption('dark');
  await expect(page.locator('html')).toHaveClass(/dark/);
  expect(updates).toHaveLength(0);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.getByRole('combobox', { name: 'Langue', exact: true })).toHaveValue('fr');
  await expect(page.getByRole('combobox', { name: 'Apparence', exact: true })).toHaveValue('dark');
  await page.getByRole('combobox', { name: 'Apparence', exact: true }).selectOption('system');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.getByRole('combobox', { name: 'Apparence', exact: true })).toHaveValue('system');
  await page.getByRole('combobox', { name: 'Apparence', exact: true }).selectOption('light');
  await page.getByRole('combobox', { name: 'Langue', exact: true }).selectOption('en');
  const audit = await new AxeBuilder({ page }).include('[aria-label="Workspace content"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(audit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(audit.violations, null, 2)).toEqual([]);
});

test('administrative navigation omits Profile and redirects direct profile URLs', async ({ page }) => {
  await mockApi(page, true);
  await page.setViewportSize({ width: 375, height: 812 });
  for (const role of ['TTO/IP Admin', 'Super Admin']) {
    await page.route('**/api/profile/me', route => route.fulfill({ json: { profile: { ...profile, role } } }));
    await page.goto('/#/dashboard/admin/overview');
    const nav = page.getByRole('navigation', { name: 'Dashboard navigation', exact: true });
    await expect(nav.getByRole('button', { name: 'Profile', exact: true })).toHaveCount(0);
    await page.goto('/#/dashboard/profile');
    await expect(page).toHaveURL(/#\/dashboard\/admin\/overview$/);
    await expect(nav.getByRole('button', { name: 'Profile', exact: true })).toHaveCount(0);
  }
});

test('home research showcase rotates and pauses during hover or keyboard interaction', async ({ page }) => {
  await mockApi(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/#/');
  const hero = page.getByRole('region', { name: 'Research focus areas', exact: true });
  await expect(hero.getByRole('heading', { name: 'Vaccine Innovation', exact: true })).toBeVisible();
  await page.clock.runFor(6500);
  await expect(hero.getByRole('heading', { name: 'Pharmaceuticals', exact: true })).toBeVisible();
  await page.mouse.move(500, 400);
  await page.clock.runFor(6500);
  await expect(hero.getByRole('heading', { name: 'Pharmaceuticals', exact: true })).toBeVisible();
  const categories = hero.getByRole('group', { name: 'Choose a research focus', exact: true });
  await categories.getByRole('button', { name: 'Diagnostics', exact: true }).click();
  await expect(hero.getByRole('heading', { name: 'Diagnostics', exact: true })).toBeVisible();
  await page.mouse.move(0, 0);
  await page.getByRole('link', { name: 'Projects', exact: true }).focus();
  await page.clock.runFor(6500);
  await expect(hero.getByRole('heading', { name: 'Vaccine Innovation', exact: true })).toBeVisible();
  const first = categories.getByRole('button', { name: 'Vaccine Innovation', exact: true });
  await first.focus();
  await page.clock.runFor(6500);
  await expect(hero.getByRole('heading', { name: 'Vaccine Innovation', exact: true })).toBeVisible();
  await first.press('End');
  await expect(hero.getByRole('heading', { name: 'Diagnostics', exact: true })).toBeVisible();
  await first.press('ArrowLeft');
  await expect(hero.getByRole('heading', { name: 'Pharmaceuticals', exact: true })).toBeVisible();
});

test('home research showcase uses supplied backgrounds, fits devices, and links to the correct pipelines', async ({ page }, testInfo) => {
  await mockApi(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/');
  const hero = page.getByRole('region', { name: 'Research focus areas', exact: true });
  const categories = [
    { title: 'Vaccine Innovation', area: 'Vaccines', image: '/images/home/vaccine-innovation.jpg' },
    { title: 'Pharmaceuticals', area: 'Pharmaceutical', image: '/images/home/pharmaceuticals.jpg' },
    { title: 'Diagnostics', area: 'Diagnostics Tools & Systems', image: '/images/home/diagnostics.jpg' },
  ];
  await expect(hero.locator('img')).toHaveCount(3);
  expect(await hero.locator('img').evaluateAll(images => images.map(image => image.getAttribute('src')))).toEqual(categories.map(category => category.image));
  await expect.poll(() => hero.locator('img').evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await expect(page.getByText('Accelerating Regional Health', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Connecting African ingenuity with global markets through cloud-first collaboration.', { exact: true })).toHaveCount(0);
  for (const width of [320, 375, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 812 });
    for (const [index, category] of categories.entries()) {
      const selector = hero.getByRole('group', { name: 'Choose a research focus', exact: true }).getByRole('button').nth(index);
      await selector.click();
      await expect(selector).toHaveAttribute('aria-pressed', 'true');
      await expect(hero.getByRole('heading', { name: category.title, exact: true })).toBeVisible();
      await expect(hero.getByRole('link')).toHaveAttribute('href', `#/projects?track=${encodeURIComponent(category.area)}`);
      expect((await selector.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      expect(await hero.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    }
    await hero.getByRole('group', { name: 'Choose a research focus', exact: true }).getByRole('button').first().click();
    if (width === 375 || width === 1440) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: testInfo.outputPath(`home-showcase-${width}.png`) });
    }
  }
  await page.setViewportSize({ width: 375, height: 812 });
  for (const dark of [false, true]) {
    if (dark) await page.getByRole('button', { name: 'Toggle light and dark theme', exact: true }).click();
    const audit = await new AxeBuilder({ page }).include('section[aria-roledescription="carousel"]').withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    expect(audit.violations.filter(issue => ['critical', 'serious'].includes(issue.impact || '')), JSON.stringify(audit.violations, null, 2)).toEqual([]);
  }
  await hero.getByRole('group', { name: 'Choose a research focus', exact: true }).getByRole('button', { name: 'Diagnostics', exact: true }).click();
  await hero.getByRole('link').click();
  await expect(page).toHaveURL(/projects\?track=Diagnostics%20Tools%20%26%20Systems$/);
  await expect(page.getByRole('heading', { name: 'Research Pipeline', exact: true })).toBeVisible();
});
