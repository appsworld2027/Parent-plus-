import { expect, test, type Page, type TestInfo, type BrowserContext, type Browser } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

const appUrl = new URL(process.env.QA_DEPLOYMENT_URL || '');
const appOrigin = appUrl.origin;
const devOrigin = 'https://zcgcnycnanqkbdlwojln.supabase.co';
const runId = process.env.QA_RUN_ID || 'missing-run-id';
const coachEmail = process.env.QA_COACH_EMAIL || '';
const coachPassword = process.env.QA_COACH_PASSWORD || '';
const parentEmail = process.env.QA_PARENT_EMAIL || '';
const parentPassword = process.env.QA_PARENT_PASSWORD || '';
const staffEmail = process.env.QA_STAFF_EMAIL || '';
const staffPassword = process.env.QA_STAFF_PASSWORD || '';
const sessionFile = path.join(process.env.QA_FIXTURE_DIR || 'qa-results/write-journeys/private', 'sessions.json');
const completedFile = path.join(path.dirname(sessionFile), 'completed-scenarios.json');
const sessionManifest: { run_id: string; started_roles: string[]; sessions: Record<string, { access_token: string; refresh_token: string }> } = { run_id: runId, started_roles: [], sessions: {} };
const academyName = 'QA-' + runId + '-Academy';
const batchName = 'QA-' + runId + '-Batch';
const unassignedBatchName = 'QA-' + runId + '-Unassigned-Batch';
const studentName = 'QA Student ' + runId;
const parentName = 'QA Parent ' + runId;
const familyName = 'QA-' + runId + '-Family';
const childName = 'QA Child ' + runId;
const screenshotDir = process.env.QA_SCREENSHOT_DIR || 'qa-results/write-journeys/screenshots';
const diagnosticsDir = path.join(path.dirname(screenshotDir), 'diagnostics');

// Exact read RPCs use POST transport. Keep them out of mutation evidence.
const readOnlyRpcs = new Set([
  'get_coach_feedback_reactions',
  'list_message_inbox',
  'get_parent_today_signals',
  'get_parent_announcements',
  'get_parent_teaching_paths',
  'assistant_my_access',
  'get_coach_parent_requests',
  'student_safety_flags',
  'get_student_safety_card', // STABLE SECURITY DEFINER SELECT; authenticated owner-only, email-verified; anon execution revoked.
  'preview_parent_link',
  'get_parent_coach_connections',
  'get_parent_media_permissions',
  'get_parent_connection_requests',
  'list_assistants',
  'list_assistant_invites',
  'assistant_classes',
  'assistant_class_roster',
  'get_fee_invoice',
  'get_parent_attendance_sessions',
  // Q3 V5-V8 journeys: read RPCs (STABLE or SELECT-only), owner-scoped.
  'get_coach_families',
  'fee_reconciliation',
  'get_fee_payment_target',
  'get_coach_teaching_path',
  // Q9 (QA-DEF-901): STABLE SECURITY DEFINER SELECT added by #253 (D-04); caller-scoped via auth.uid().
  'my_staff_academy',
  // Q9: STABLE SECURITY DEFINER read of the caller's own listing (candidate 202611270024); opened by My Class Page.
  'get_my_provider_listing',
  // Q31 (allow-list drift found on the MM/development preview, 6 Dec): STABLE SECURITY DEFINER reads, caller-scoped.
  'get_my_coach_page', // candidate 202611290040: caller's own coach page (My Class Page).
  'announcement_audience', // candidate 202612051320: owner-only batch audience (Today / My week).
  'list_staff' // candidate 202612051530: owner/admin-only staff list (Staff and roles).
]);
const allowedRpcs = new Set([
  ...readOnlyRpcs,
  'create_academy',
  'save_student_profile',
  'save_class_session',
  'save_class_attendance_checked',
  'issue_parent_link_invite',
  'claim_parent_link',
  'review_parent_connection_request',
  'create_assistant_invite',
  'redeem_assistant_invite',
  'assistant_save_attendance',
  'create_fee_invoice',
  'record_manual_fee_payment',
  'reverse_manual_fee_payment',
  'void_fee_invoice',
  // Q31 (QA-DEF-2007 carry-over): coach sets a future last class date through Students > Leave this batch.
  'end_enrolment',
  // Q31: called before monthly invoices; only re-syncs existing fee_plan_versions, which a run never creates (no-op).
  'apply_due_fee_plans',
  // R6 (run 47817538354): Fee plan > Save payment details (coach-v5-upi-X-002) writes the run academy's own
  // academy_payment_settings row, which qa_cleanup_parent_plus_run removes (QA-DEF-301 fix).
  'set_academy_payment_settings'
]);
// Q31: best-effort content-free "connected" push after a Parent approval (src/roster/familiesService.ts notifyConnected).
// Fictional run accounts register no device; push_sends rows are removed by qa_cleanup_parent_plus_run.
const allowedPostFunctions = new Set(['/functions/v1/notify-batch']);
const allowedPostTables = new Set([
  '/rest/v1/batches',
  '/rest/v1/parent_families',
  '/rest/v1/family_children',
  '/rest/v1/family_todos'
]);

type Diagnostic = {
  pageErrors: string[];
  consoleErrors: string[];
  authMutationRequests: string[];
  authLoginRequests: string[];
  blockedWrites: { method: string; origin: string; path: string }[];
  allowedReads: string[];
  allowedWrites: string[];
  screenshotCount: number;
};
let activeDiagnostics = new Map<Page, Diagnostic>();
let activePages: Page[] = [];
let extraContexts: BrowserContext[] = [];
let inviteCode = '';

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'screen';
}
function safeText(value: string) {
  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/sb_(?:publishable|secret)_[A-Za-z0-9_-]+/g, '[redacted-key]')
    .replace(/([?&](?:code|token|access_token|refresh_token|sb_flow_id|assistant_invite)=)[^&\s]*/gi, '$1[redacted]')
    .replace(/\b[a-f0-9]{64}\b/gi, '[redacted-invite]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted-session]')
    .slice(0, 1200);
}
async function installGuard(page: Page) {
  const diagnostic: Diagnostic = {
    pageErrors: [],
    consoleErrors: [],
    authMutationRequests: [],
    authLoginRequests: [],
    blockedWrites: [],
    allowedReads: [],
    allowedWrites: [],
    screenshotCount: 0
  };
  activeDiagnostics.set(page, diagnostic);
  activePages.push(page);
  page.on('pageerror', error => diagnostic.pageErrors.push(safeText(error.message)));
  page.on('console', message => {
    if (message.type() === 'error') diagnostic.consoleErrors.push(safeText(message.text()));
  });
  page.on('request', request => {
    try {
      const url = new URL(request.url());
      if (url.origin === devOrigin && /^\/auth\/v1\/(signup|recover|resend)(?:$|\/)/.test(url.pathname)) {
        diagnostic.authMutationRequests.push(request.method() + ' ' + url.pathname);
      }
      if (url.origin === devOrigin && url.pathname === '/auth/v1/token' && request.method() === 'POST') {
        diagnostic.authLoginRequests.push(request.method() + ' ' + url.pathname);
      }
    } catch { /* Non-HTTP browser requests are not authentication mutations. */ }
  });
  await page.route('**/*', async route => {
    const request = route.request();
    let url: URL;
    try { url = new URL(request.url()); }
    catch { await route.abort(); return; }
    const method = request.method();
    if (url.origin === appOrigin && ['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      await route.continue();
      return;
    }
    if (url.origin === devOrigin) {
      if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
        await route.continue();
        return;
      }
      if (method === 'POST' && ['/auth/v1/token', '/auth/v1/logout'].includes(url.pathname)) {
        diagnostic.allowedWrites.push(method + ' ' + url.pathname);
        await route.continue();
        return;
      }
      if (method === 'POST' && url.pathname.startsWith('/rest/v1/rpc/')) {
        const rpc = url.pathname.slice('/rest/v1/rpc/'.length);
        if (allowedRpcs.has(rpc)) {
          const request = method + ' ' + url.pathname;
          if (readOnlyRpcs.has(rpc)) diagnostic.allowedReads.push(request);
          else diagnostic.allowedWrites.push(request);
          await route.continue();
          return;
        }
      }
      if (method === 'POST' && (allowedPostTables.has(url.pathname) || allowedPostFunctions.has(url.pathname))) {
        diagnostic.allowedWrites.push(method + ' ' + url.pathname);
        await route.continue();
        return;
      }
    }
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      diagnostic.blockedWrites.push({ method, origin: url.origin, path: url.pathname });
    }
    await route.abort();
  });
}
async function capture(page: Page, scenarioId: string, label: string) {
  const diagnostic = activeDiagnostics.get(page);
  if (!diagnostic) throw new Error('Browser diagnostics were not installed.');
  await fs.mkdir(screenshotDir, { recursive: true });
  const filename = scenarioId + '--' + slug(label) + '-' + (diagnostic.screenshotCount + 1) + '.png';
  const filepath = path.join(screenshotDir, filename);
  await page.screenshot({ path: filepath, fullPage: true, animations: 'disabled', timeout: 20000,
    mask: [page.getByLabel('Password', { exact: true }), page.getByLabel('Parent invitation code', { exact: true }), page.getByLabel('Coach invitation code', { exact: true }), page.getByLabel('Invite link', { exact: true }), page.getByText(/\b[a-f0-9]{64}\b/i)] });
  diagnostic.screenshotCount++;
  await test.info().attach(label, { path: filepath, contentType: 'image/png' });
}
async function persistSessions() {
  await fs.mkdir(path.dirname(sessionFile), { recursive: true });
  await fs.writeFile(sessionFile, JSON.stringify(sessionManifest, null, 2) + '\n', { mode: 0o600 });
  await fs.chmod(sessionFile, 0o600);
}
async function signIn(page: Page, role: 'coach' | 'parent' | 'staff', assistantInviteToken?: string) {
  const email = role === 'coach' ? coachEmail : role === 'parent' ? parentEmail : staffEmail;
  const password = role === 'coach' ? coachPassword : role === 'parent' ? parentPassword : staffPassword;
  if (!email || !password) throw new Error('The run-scoped fictional ' + role + ' fixture is missing.');
  // A failed test can restart the Playwright worker; never discard earlier session evidence.
  try { Object.assign(sessionManifest, JSON.parse(await fs.readFile(sessionFile, 'utf8'))); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  if (!sessionManifest.started_roles.includes(role)) sessionManifest.started_roles.push(role);
  await persistSessions();
  const loginUrl = new URL(role === 'parent' ? '/parent' : '/', appUrl);
  if (role === 'staff' && assistantInviteToken) loginUrl.searchParams.set('assistant_invite', assistantInviteToken);
  await page.goto(loginUrl.href, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Welcome back.', exact: true })).toBeVisible();
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  const tokenResponse = page.waitForResponse(response =>
    response.url().startsWith(devOrigin + '/auth/v1/token?') &&
    response.request().method() === 'POST',
    { timeout: 25000 }
  );
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const response = await tokenResponse;
  expect(response.ok(), 'Supabase DEV password sign-in should succeed').toBeTruthy();
  const session = await response.json();
  if (!session?.access_token || !session?.refresh_token) throw new Error('Supabase sign-in did not return a revocable session.');
  sessionManifest.sessions[role] = { access_token: session.access_token, refresh_token: session.refresh_token };
  await persistSessions();
}
async function newPage(browser: Browser) {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 } });
  extraContexts.push(context);
  const page = await context.newPage();
  await installGuard(page);
  return page;
}
const scheduleTimeZone = 'Asia/Kolkata';
function localDateAndTime(offsetMinutes: number, anchor: Date) {
  const format = (value: Date) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: scheduleTimeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(value);
    const p = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return { date: p.year + '-' + p.month + '-' + p.day, time: p.hour + ':' + p.minute };
  };
  const starts = new Date(anchor.getTime() + offsetMinutes * 60000);
  const ends = new Date(starts.getTime() + 45 * 60000);
  const start = format(starts), end = format(ends);
  const day = new Intl.DateTimeFormat('en-US', { timeZone: scheduleTimeZone, weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(starts);
  const part = (name: string) => day.find(value => value.type === name)!.value;
  return { today: start.date, startTime: start.time, endDate: end.date, endTime: end.time, dayLabel: part('weekday') + ', ' + part('day') + ' ' + part('month') };
}
async function createAdditionalClass(page: Page, batch: string, timing: ReturnType<typeof localDateAndTime>) {
  await page.getByRole('button', { name: 'Add a class', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Class details', exact: true })).toBeVisible();
  await page.getByLabel('Class batch', { exact: true }).selectOption({ label: batch });
  await page.getByLabel('Start date (YYYY-MM-DD)', { exact: true }).fill(timing.today);
  await page.getByLabel('Start time (HH:MM, 24 hour)', { exact: true }).fill(timing.startTime);
  await page.getByLabel('End time (HH:MM, 24 hour)', { exact: true }).fill(timing.endTime);
  if (timing.endDate !== timing.today) {
    await page.getByRole('button', { name: 'More class settings', exact: true }).click();
    await page.getByLabel('End date (YYYY-MM-DD)', { exact: true }).fill(timing.endDate);
  }
  await page.getByRole('button', { name: 'Save class', exact: true }).click();
  // A future class is Scheduled, not Missing attendance. Verify the saved day card
  // by its batch and exact start time for both past and future classes.
  await expect(page.getByRole('button', { name: timing.dayLabel, exact: true })).toHaveAttribute('aria-pressed', 'true', { timeout: 30000 });
  await expect(page.getByRole('heading', { name: timing.dayLabel, exact: true })).toBeVisible();
  const savedClass = page.getByRole('button', { name: 'Attendance for ' + batch + ' at ' + timing.startTime, exact: true });
  await expect(savedClass).toBeVisible({ timeout: 30000 });
  await expect(savedClass).toBeEnabled({ timeout: 30000 });
  return timing;
}

// A failure blocks only scenarios that actually consume its fixtures, not unrelated roles.
test.describe.configure({ mode: 'default' });
const prerequisites: Record<string, string[]> = {
  'core-roster-X-001': ['core-academy-onboarding-X-002'],
  'core-roster-X-002': ['core-academy-onboarding-X-002'],
  'core-classes-attendance-X-001': ['core-academy-onboarding-X-002'],
  'core-classes-attendance-X-002': ['core-roster-X-002'],
  'QA-SCH-CONTRAST-001': ['core-classes-attendance-X-002'],
  'core-parent-identity-X-001': ['core-roster-X-002', 'core-parent-workspace-X-002'],
  'core-parent-identity-X-002': ['core-parent-identity-X-001'],
  'core-fees-X-001': ['core-academy-onboarding-X-002'],
  'core-fees-X-002': ['core-roster-X-002'],
  'staff-assistant-invite-X-001': ['core-classes-attendance-X-002'],
  'coach-v5-families-X-001': ['core-roster-X-002'],
  'coach-v5-upi-X-001': ['core-academy-onboarding-X-002'],
  'coach-v5-recon-X-001': ['core-academy-onboarding-X-002'],
  'coach-v6-growth-X-001': ['core-academy-onboarding-X-002'],
  'coach-v6-classpage-X-001': ['core-academy-onboarding-X-002'],
  'coach-v6-feetypes-X-001': ['core-academy-onboarding-X-002'],
  'coach-v7-paths-X-001': ['core-roster-X-002'],
  'coach-v7-cards-X-001': ['core-roster-X-002'],
  'coach-v8-reports-X-001': ['core-academy-onboarding-X-002'],
  'coach-v6-myweek-X-001': ['core-roster-X-002'],
  'coach-v6-notbuilt-X-001': ['core-academy-onboarding-X-002'],
  // Q31: checks carried over from e2e/qa-hosted/q20-coach-v5-v8.spec.ts onto the run's provisioned accounts.
  'Q20-P01': ['core-academy-onboarding-X-002'],
  'Q20-P03': ['core-fees-X-002'],
  'Q20-P02': ['core-fees-X-002'],
  'Q20-P05': ['core-parent-identity-X-002', 'core-fees-X-002'],
  'Q20-P04': ['core-roster-X-002']
};
async function completedScenarios(): Promise<string[]> {
  try { return JSON.parse(await fs.readFile(completedFile, 'utf8')); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; return []; }
}

test.beforeEach(async ({ page }, info) => {
  activeDiagnostics = new Map<Page, Diagnostic>();
  activePages = [];
  extraContexts = [];
  inviteCode = '';
  const id = info.title.trim().split(/\s+/, 1)[0];
  const completed = await completedScenarios();
  const missing = (prerequisites[id] || []).filter(dep => !completed.includes(dep));
  // Fail closed with a precise prerequisite diagnosis, preserving the contract gate.
  if (missing.length) throw new Error('Blocked by incomplete fixture prerequisite: ' + missing.join(', '));
  await installGuard(page);
});

test.afterEach(async ({}, info: TestInfo) => {
  const scenarioId = info.title.trim().split(/\s+/, 1)[0];
  const violations: string[] = [];
  let pageIndex = 0;
  for (const page of activePages) {
    const diagnostic = activeDiagnostics.get(page);
    if (!diagnostic) continue;
    try { await capture(page, scenarioId, (info.status === 'passed' ? 'final-screen-' : 'attempted-failure-') + pageIndex); }
    catch { /* Failed navigation remains a Playwright failure and may have no screenshot. */ }
    let pageUrl = '';
    try {
      const current = new URL(page.url());
      current.search = '';
      current.hash = '';
      pageUrl = current.origin + current.pathname;
    } catch { pageUrl = '[unavailable]'; }
    await fs.mkdir(diagnosticsDir, { recursive: true });
    await fs.writeFile(
      path.join(diagnosticsDir, slug(info.title) + '-' + pageIndex + '.json'),
      JSON.stringify({
        test_title: info.title,
        status: info.status,
        page_url: pageUrl,
        page_errors: diagnostic.pageErrors,
        console_errors: diagnostic.consoleErrors,
        auth_mutation_requests: diagnostic.authMutationRequests,
        auth_login_requests: diagnostic.authLoginRequests,
        blocked_writes: diagnostic.blockedWrites,
        allowed_read_paths: diagnostic.allowedReads,
        allowed_write_paths: diagnostic.allowedWrites,
        screenshot_count: diagnostic.screenshotCount,
        note: 'Paths and error text only. No request bodies, cookies, headers, passwords, access tokens or invitation codes are recorded.'
      }, null, 2) + '\n'
    );
    if (diagnostic.authMutationRequests.length) violations.push('Unexpected browser Auth mutation request.');
    if (diagnostic.blockedWrites.some(item => item.origin === devOrigin)) violations.push('An unapproved DEV write was blocked.');
    if (diagnostic.pageErrors.length) violations.push('The application emitted an uncaught browser error.');
    pageIndex++;
  }
  for (const context of extraContexts) {
    try { await context.close(); } catch { /* Context may already be closed after a browser failure. */ }
  }
  expect(violations, 'Authenticated QA must use only allowlisted DEV writes and must not bypass email confirmation.').toEqual([]);
  if (info.status === 'passed') {
    const completed = await completedScenarios();
    if (!completed.includes(scenarioId)) completed.push(scenarioId);
    await fs.mkdir(path.dirname(completedFile), { recursive: true });
    await fs.writeFile(completedFile, JSON.stringify(completed), { mode: 0o600 });
  }
});

test('core-academy-onboarding-X-001 coach sign-in opens academy onboarding', async ({ page }) => {
  await signIn(page, 'coach');
  await expect(page.getByRole('heading', { name: 'Your teaching profile' })).toBeVisible(); // FB16 UX: three-step set-up
  await capture(page, 'core-academy-onboarding-X-001', 'coach-academy-onboarding');
});

test('core-academy-onboarding-X-002 coach creates a new academy in DEV', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('radio', { name: 'I am a teacher' }).click();
  await page.getByLabel('Your name', { exact: true }).fill('Fictional Coach ' + runId);
  await page.getByRole('radio', { name: 'F', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Drawing' }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByLabel('Your academy name', { exact: true }).fill(academyName);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('radio', { name: 'Add students' }).click();
  const academyResponse = page.waitForResponse(response =>
    response.url().startsWith(devOrigin + '/rest/v1/academies?') &&
    response.request().method() === 'GET' &&
    response.status() === 200,
    { timeout: 30000 }
  );
  await capture(page, 'core-academy-onboarding-X-002', 'academy-form-before-save');
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Students', exact: true })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(academyName, { exact: true })).toBeVisible();
  const academyPayload = await (await academyResponse).json();
  const createdAcademy = Array.isArray(academyPayload)
    ? academyPayload.find((row: { name?: string }) => row.name === academyName)
    : academyPayload;
  expect(createdAcademy?.name).toBe(academyName);
  expect(createdAcademy?.timezone).toBe('Asia/Kolkata');
  expect(createdAcademy?.currency).toBe('INR');
  await capture(page, 'core-academy-onboarding-X-002', 'academy-created-with-INR-and-IST');
});

test('core-roster-X-001 coach opens the student roster', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Students', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add a student', exact: true })).toBeVisible();
  await capture(page, 'core-roster-X-001', 'roster-open');
});

test('core-roster-X-002 coach creates a batch and enrols a fictional student', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Create a batch', exact: true }).click();
  await page.getByLabel('Batch name', { exact: true }).fill(batchName);
  await page.getByLabel('Room or location', { exact: true }).fill('QA Fee Room');
  await page.getByLabel('Monthly fee (₹)', { exact: true }).fill('2500');
  await capture(page, 'core-roster-X-002', 'batch-form-before-save');
  await page.getByRole('button', { name: 'Save batch', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Batch saved');
  await capture(page, 'core-roster-X-002', 'fee-enabled-batch-saved');
  await page.getByRole('button', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Add a student', exact: true }).click();
  await page.getByLabel('Student name', { exact: true }).fill(studentName);
  await page.getByLabel('Guardian name', { exact: true }).fill(parentName);
  await page.getByLabel('Guardian email', { exact: true }).fill(parentEmail);
  await page.getByRole('checkbox', { name: batchName, exact: true }).click();
  await capture(page, 'core-roster-X-002', 'student-enrolment-before-save');
  await page.getByRole('button', { name: 'Save student', exact: true }).click();
  await expect(page.getByRole('button', { name: 'View profile for ' + studentName, exact: true })).toBeVisible({ timeout: 25000 });
  await expect(page.getByRole('button', { name: batchName, exact: true })).toBeVisible();
  await capture(page, 'core-roster-X-002', 'student-enrolment-saved');
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Create a batch', exact: true }).click();
  await page.getByLabel('Batch name', { exact: true }).fill(unassignedBatchName);
  await page.getByLabel('Room or location', { exact: true }).fill('QA Unassigned Room');
  await page.getByLabel('Monthly fee (₹)', { exact: true }).fill('1000');
  await page.getByRole('button', { name: 'Save batch', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Batch saved');
  await expect(page.getByText(unassignedBatchName, { exact: true })).toBeVisible();
  await capture(page, 'core-roster-X-002', 'student-and-second-unassigned-batch-created');
});

test('core-classes-attendance-X-001 coach opens the class schedule', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Schedule', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add a class', exact: true })).toBeVisible();
  await capture(page, 'core-classes-attendance-X-001', 'schedule-open');
});

test('core-classes-attendance-X-002 coach creates a class and saves attendance', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  // Anchor all fixture sessions to one clock. Near IST midnight the ended
  // session may start on the prior local date and finish today; that is valid
  // backfill attendance and avoids a time-of-day test block. The run owns it.
  const anchor = new Date();
  const ended = localDateAndTime(-60, anchor);
  await createAdditionalClass(page, batchName, ended);
  await createAdditionalClass(page, batchName, localDateAndTime(30, anchor));
  await createAdditionalClass(page, unassignedBatchName, localDateAndTime(90, anchor));
  // The Missing-attendance list is sorted by start time and its label carries only batch and day, so a
  // +30 minute class that has ended by now would share the name. The -60 class always starts first: take .first().
  const attendanceButton = page.getByRole('button', { name: 'Open attendance for ' + batchName + ' on ' + ended.dayLabel, exact: true }).first();
  await expect(attendanceButton).toBeVisible({ timeout: 30000 });
  await expect(attendanceButton).toBeEnabled({ timeout: 30000 });
  await attendanceButton.click();
  await expect(page.getByRole('heading', { name: 'Class attendance', exact: true })).toBeVisible();
  await page.getByRole('radio', { name: studentName + ': present', exact: true }).click();
  await capture(page, 'core-classes-attendance-X-002', 'attendance-before-save');
  await page.getByRole('button', { name: 'Save attendance to class', exact: true }).click();
  // The same line shows inline and in the action-feedback area.
  await expect(page.getByText(/Attendance saved to your class\. Present: 1/).first()).toBeVisible({ timeout: 25000 });
  await capture(page, 'core-classes-attendance-X-002', 'class-attendance-saved');
});

test('core-parent-workspace-X-001 parent sign-in opens the private family setup', async ({ page }) => {
  await signIn(page, 'parent');
  await expect(page.getByText('Your family, your space', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Your parent name', { exact: true })).toBeVisible();
  await capture(page, 'core-parent-workspace-X-001', 'parent-family-onboarding');
});

test('core-parent-workspace-X-002 parent creates a family and adds a fictional child', async ({ page }) => {
  await signIn(page, 'parent');
  await page.getByLabel('Your parent name', { exact: true }).fill(parentName);
  await page.getByLabel('Family name', { exact: true }).fill(familyName);
  await capture(page, 'core-parent-workspace-X-002', 'family-form-before-save');
  await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add my first child', exact: true })).toBeVisible({ timeout: 25000 });
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Child details', exact: true })).toBeVisible();
  await page.getByLabel('Child name', { exact: true }).fill(childName);
  await page.getByRole('button', { name: 'Save child', exact: true }).click();
  // QA-PC-012 shows the child name in the chooser tab and in the child card; assert inside the card.
  const childCard = page.getByRole('group', { name: childName + ' at a glance', exact: true });
  await expect(childCard).toBeVisible({ timeout: 25000 });
  await expect(childCard.getByText(childName, { exact: true })).toBeVisible();
  const reminderText = 'QA reminder ' + runId;
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await page.getByRole('button', { name: 'Add a reminder', exact: true }).click();
  await page.getByLabel('Reminder', { exact: true }).fill(reminderText);
  await page.getByRole('button', { name: 'Save family record', exact: true }).click();
  await page.getByRole('tab', { name: 'Parent Home', exact: true }).click();
  await expect(page.getByText(reminderText, { exact: true })).toBeVisible({ timeout: 25000 });
  await capture(page, 'core-parent-workspace-X-002', 'parent-family-child-and-reminder-saved');
});

test('core-parent-identity-X-001 parent claims the coach invitation and requests approval', async ({ page, browser }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for ' + studentName, exact: true }).click();
  await page.getByLabel('Invitation guardian email', { exact: true }).fill(parentEmail);
  await page.getByRole('checkbox', { name: 'I checked the intended guardian email', exact: true }).click();
  await page.getByRole('button', { name: 'Create Parent invitation', exact: true }).click();
  const code = page.getByLabel('Parent invitation code', { exact: true });
  await expect(code).toBeVisible({ timeout: 20000 });
  inviteCode = (await code.innerText()).trim();
  expect(/^[0-9a-f]{64}$/.test(inviteCode), 'Generated invitation has expected format').toBeTruthy();
  await page.addStyleTag({ content: '[aria-label="Parent invitation code"] { color: transparent !important; text-shadow: none !important; }' });
  await code.evaluate(element => { element.textContent = '[redacted QA invitation code]'; });
  await capture(page, 'core-parent-identity-X-001', 'coach-created-private-invitation');

  const parentPage = await newPage(browser);
  await signIn(parentPage, 'parent');
  await parentPage.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await parentPage.getByRole('button', { name: 'Connect a coach', exact: true }).click();
  await parentPage.getByLabel('Child receiving this feedback', { exact: true }).selectOption({ label: childName });
  await parentPage.getByLabel('Coach invitation code', { exact: true }).fill(inviteCode);
  await parentPage.getByRole('button', { name: 'Review coach invitation', exact: true }).click();
  await expect(parentPage.getByText(academyName, { exact: true })).toBeVisible();
  // The confirmation intentionally binds both identities on one line.
  await expect(parentPage.getByText('Coach student: ' + studentName + ' → Your child: ' + childName, { exact: true })).toBeVisible();
  await parentPage.getByRole('checkbox', { name: 'This is the right coach and child', exact: true }).click();
  await parentPage.getByRole('button', { name: 'Request coach approval', exact: true }).click();
  await expect(parentPage.getByText(/Connection request sent\./)).toBeVisible({ timeout: 25000 });
  await parentPage.getByRole('tab', { name: 'Parent Home', exact: true }).click();
  await expect(parentPage.getByText('Waiting for coach approval', { exact: true })).toBeVisible({ timeout: 20000 });
  await capture(parentPage, 'core-parent-identity-X-001', 'parent-requested-coach-connection-pending');
});

test('core-parent-identity-X-002 coach approves the parent and the parent sees the connection', async ({ page, browser }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for ' + studentName, exact: true }).click();
  await expect(page.getByText('Coach student: ' + studentName, { exact: true })).toBeVisible({ timeout: 25000 });
  await page.getByRole('checkbox', { name: 'I verified the guardian and child match for ' + studentName, exact: true }).click();
  await page.getByRole('button', { name: 'Approve Parent connection for ' + studentName, exact: true }).click();
  // v4 claim card (S-13) confirms with "Connected." (plus the held-update count when there are any).
  await expect(page.getByText(/^Connected\.( \d+ held updates? delivered\.)?$/)).toBeVisible({ timeout: 25000 });
  await capture(page, 'core-parent-identity-X-002', 'coach-approved-parent-connection');

  const parentPage = await newPage(browser);
  await signIn(parentPage, 'parent');
  await expect(parentPage.getByText('Your coach is connected', { exact: true })).toBeVisible({ timeout: 25000 });
  await parentPage.getByRole('tab', { name: 'Parent Explore', exact: true }).click();
  await expect(parentPage.getByText('Coach’s student record: ' + studentName, { exact: true })).toBeVisible({ timeout: 25000 });
  await expect(parentPage.getByText(academyName, { exact: true })).toBeVisible();
  await capture(parentPage, 'core-parent-identity-X-002', 'parent-sees-approved-student-connection');
});

test('core-fees-X-001 coach opens the Fees screen without errors', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible({ timeout: 25000 });
  await expect(page.getByRole('button', { name: 'Refresh fees', exact: true })).toBeEnabled();
  await capture(page, 'core-fees-X-001', 'fees-screen-open');
});

test('core-fees-X-002 coach creates an invoice, records a synthetic payment, reverses it and voids the invoice', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible({ timeout: 25000 });
  await page.getByRole('button', { name: 'Create monthly invoices', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Monthly invoices', exact: true })).toBeVisible();
  const currentMonth = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'Asia/Kolkata' }).format(new Date());
  await page.getByRole('button', { name: currentMonth, exact: true }).click();
  await expect(page.getByTestId('monthly-summary')).toContainText('1 invoice');
  await expect(page.getByTestId('monthly-summary')).toContainText('₹2,500');
  await expect(page.getByText(studentName + ' (' + batchName + ') ₹2,500', { exact: true })).toBeVisible();
  await capture(page, 'core-fees-X-002', 'monthly-invoice-review');
  await page.getByRole('button', { name: 'Create these invoices', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm fee save', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Invoice created.');
  await page.getByRole('button', { name: 'Open invoice for ' + studentName, exact: true }).click();
  await expect(page.getByText('Balance ₹2,500', { exact: true })).toBeVisible();
  await capture(page, 'core-fees-X-002', 'invoice-created-and-open');
  await page.getByRole('button', { name: 'Record manual payment', exact: true }).click();
  await page.getByRole('textbox', { name: 'Amount received (₹)', exact: true }).fill('1000');
  await page.getByRole('button', { name: 'Review manual payment', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm fee save', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Manual payment recorded.');
  await expect(page.getByText('Balance ₹1,500', { exact: true })).toBeVisible();
  await expect(page.getByTestId('fee-receipt').filter({ hasText: '₹1,000' })).toBeVisible();
  await capture(page, 'core-fees-X-002', 'synthetic-manual-payment-recorded');
  await page.getByRole('button', { name: 'Reverse', exact: true }).click();
  await page.getByRole('textbox', { name: 'Reason (required)', exact: true }).fill('Synthetic QA correction ' + runId);
  await page.getByRole('button', { name: 'Review correction', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm fee save', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Manual record reversed.');
  await expect(page.getByText('Balance ₹2,500', { exact: true })).toBeVisible();
  await expect(page.getByText(new RegExp('Reason: Synthetic QA correction ' + runId))).toBeVisible();
  await capture(page, 'core-fees-X-002', 'synthetic-payment-reversed');
  await page.getByRole('textbox', { name: 'Reason (required)', exact: true }).fill('Synthetic QA void ' + runId);
  await page.getByRole('button', { name: 'Void invoice', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm fee save', exact: true }).click();
  await expect(page.getByText('Voided invoice', { exact: true })).toBeVisible();
  await capture(page, 'core-fees-X-002', 'invoice-voided-with-audit-history');
  await page.reload();
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await page.getByRole('button', { name: 'Open invoice for ' + studentName, exact: true }).click();
  await expect(page.getByText('Voided invoice', { exact: true })).toBeVisible();
  await expect(page.getByText(new RegExp('Synthetic QA correction ' + runId)).first()).toBeVisible();
  await capture(page, 'core-fees-X-002', 'voided-invoice-history-survives-reload');
});

test('staff-assistant-invite-X-001 owner invites a Staff user who redeems, re-signs in and can mark attendance only for the assigned batch', async ({ page, browser }) => {
  await signIn(page, 'coach');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Staff and roles', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Assistants', exact: true })).toBeVisible();
  // Staff and roles lists "Admin and coaches" first, then "Assistants": both offer per-batch checkboxes; the Assistants one is last.
  await page.getByRole('checkbox', { name: 'Batch ' + batchName, exact: true }).last().click();
  await page.getByRole('button', { name: 'Create invite link', exact: true }).click();
  const inviteInput = page.getByLabel('Invite link', { exact: true });
  await expect(inviteInput).toBeVisible({ timeout: 20000 });
  const inviteUrl = await inviteInput.inputValue();
  const token = new URL(inviteUrl).searchParams.get('assistant_invite') || '';
  expect(/^[0-9a-f]{64}$/.test(token), 'Generated staff invitation has expected format').toBeTruthy();
  await page.getByRole('button', { name: 'Hide link', exact: true }).click();
  await capture(page, 'staff-assistant-invite-X-001', 'owner-created-single-use-staff-invite');

  const staffPage = await newPage(browser);
  await signIn(staffPage, 'staff', token);
  await expect(staffPage.getByRole('heading', { name: academyName, exact: true })).toBeVisible({ timeout: 30000 });
  await expect(staffPage.getByText('You can mark attendance for: ' + batchName, { exact: false })).toBeVisible();
  await expect(staffPage.getByRole('button', { name: new RegExp('^Open ' + batchName + ' ') })).toHaveCount(2);
  await expect(staffPage.getByRole('button', { name: new RegExp('^Open ' + unassignedBatchName + ' ') })).toHaveCount(0);
  await expect(staffPage.getByRole('tab', { name: 'Fees', exact: true })).toHaveCount(0);
  await expect(staffPage.getByRole('tab', { name: 'Messages', exact: true })).toHaveCount(0);
  await capture(staffPage, 'staff-assistant-invite-X-001', 'staff-sees-only-assigned-batch');

  await staffPage.getByRole('button', { name: new RegExp('^Open ' + batchName + ' ') }).last().click();
  await expect(staffPage.getByText('Mark each student', { exact: true })).toBeVisible();
  await staffPage.getByRole('radio', { name: studentName + ' present', exact: true }).click();
  await staffPage.getByRole('button', { name: 'Save attendance', exact: true }).click();
  await expect(staffPage.getByText('Attendance saved.', { exact: true })).toBeVisible({ timeout: 25000 });
  await capture(staffPage, 'staff-assistant-invite-X-001', 'staff-saved-attendance-for-assigned-batch');

  await staffPage.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(staffPage.getByRole('heading', { name: 'Welcome back.', exact: true })).toBeVisible({ timeout: 25000 });
  await signIn(staffPage, 'staff');
  await expect(staffPage.getByRole('heading', { name: academyName, exact: true })).toBeVisible({ timeout: 30000 });
  await expect(staffPage.getByText('You can mark attendance for: ' + batchName, { exact: false })).toBeVisible();
  await expect(staffPage.getByRole('button', { name: new RegExp('^Open ' + unassignedBatchName + ' ') })).toHaveCount(0);
  await capture(staffPage, 'staff-assistant-invite-X-001', 'staff-access-persists-after-fresh-sign-in');
});

// The diagnostic creates an additional class; run it after the Staff fixture count checks.
test('QA-SCH-CONTRAST-001 capture Schedule Not marked chip contrast and enlarged text evidence', async ({ page }) => {
  await signIn(page, 'coach');
  // A separate run-owned batch makes the exact diagnostic row unambiguous even
  // if an earlier future class has become overdue during a slow journey run.
  const contrastBatch = batchName + '-Contrast';
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Create a batch', exact: true }).click();
  await page.getByLabel('Batch name', { exact: true }).fill(contrastBatch);
  await page.getByLabel('Room or location', { exact: true }).fill('QA Contrast Room');
  await page.getByRole('button', { name: 'Save batch', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Batch saved');
  await page.getByRole('tab', { name: 'Schedule', exact: true }).click();
  const timing = localDateAndTime(-90, new Date());
  await createAdditionalClass(page, contrastBatch, timing);
  const missingClass = page.getByRole('button', { name: 'Open attendance for ' + contrastBatch + ' on ' + timing.dayLabel, exact: true }).filter({ hasText: 'Not marked' });
  await expect(missingClass).toHaveCount(1, { timeout: 30000 });
  const chip = missingClass.getByText('Not marked', { exact: true });
  await expect(chip).toBeVisible({ timeout: 30000 });
  await expect(chip).toHaveCSS('color', 'rgb(0, 0, 0)');
  await expect(chip.locator('..')).toHaveCSS('background-color', 'rgb(242, 213, 138)');
  const linear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  };
  const luminance = (rgb: number[]) => 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
  const foregroundLuminance = luminance([0, 0, 0]);
  const backgroundLuminance = luminance([242, 213, 138]);
  const contrastRatio = (backgroundLuminance + 0.05) / (foregroundLuminance + 0.05);
  expect(contrastRatio, 'Rendered black-on-sun chip contrast must meet WCAG AA').toBeGreaterThanOrEqual(4.5);
  await capture(page, 'core-classes-attendance-X-030', 'not-marked-chip-default');

  const className = await chip.getAttribute('class');
  const textClass = (className || '').split(/\s+/).find(Boolean);
  expect(textClass).toBeTruthy();
  await page.addStyleTag({ content: '.' + textClass + ' { font-size: 22px !important; line-height: 28px !important; }' });
  await expect(chip).toHaveCSS('font-size', '22px');
  const textBox = await chip.boundingBox();
  const chipBox = await chip.locator('..').boundingBox();
  expect(textBox).not.toBeNull();
  expect(chipBox).not.toBeNull();
  expect(textBox!.x).toBeGreaterThanOrEqual(chipBox!.x - 1);
  expect(textBox!.x + textBox!.width).toBeLessThanOrEqual(chipBox!.x + chipBox!.width + 1);
  expect(textBox!.y).toBeGreaterThanOrEqual(chipBox!.y - 1);
  expect(textBox!.y + textBox!.height).toBeLessThanOrEqual(chipBox!.y + chipBox!.height + 1);
  await capture(page, 'core-classes-attendance-X-030', 'not-marked-chip-enlarged');
});

// ---- Q31: Q20 hosted checks (was e2e/qa-hosted/q20-coach-v5-v8.spec.ts), now on the run's provisioned accounts ----
// The data comes from this run: the core-fees-X-002 invoice history (receipt + reversal), a next-month invoice
// created here through the Fees UI, a future leave date set through Students, and the approved Parent connection.
// Pins (test.fail) stay only for defects that are still open; a pin that starts passing fails the run so it is removed.
function istMonthStart(offset: number) {
  const [year, month] = new Intl.DateTimeFormat('en-CA', { timeZone: scheduleTimeZone, year: 'numeric', month: '2-digit' }).format(new Date()).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + offset, 1));
}
function monthLabel(offset: number) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(istMonthStart(offset));
}
function lastDayOfMonth(offset: number) {
  return new Date(istMonthStart(offset + 1).getTime() - 86400000).toISOString().slice(0, 10);
}

test('Q20-P01 QA-DEF-507 fees month chips follow v4 (previous, current and next month)', async ({ page }) => {
  // Q18 correction (6 Dec): QA-DEF-507 is not a defect. v4 (TODAY 2026-11-28) shows Oct, Nov, Dec with Nov selected,
  // i.e. the previous, current and next month, which is what the app renders. No pin.
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible({ timeout: 25000 });
  for (const offset of [-1, 0, 1]) {
    await expect(page.getByRole('button', { name: monthLabel(offset), exact: true })).toBeVisible({ timeout: 10000 });
  }
  await expect(page.getByRole('button', { name: monthLabel(-2), exact: true })).toHaveCount(0);
  await capture(page, 'Q20-P01', 'fees-month-chips');
});

test('Q20-P03 QA-DEF-2003 receipt and reversal times are shown in local format, not raw ISO', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible({ timeout: 25000 });
  await page.getByRole('button', { name: 'Open invoice for ' + studentName, exact: true }).click();
  await expect(page.getByText('Voided invoice', { exact: true })).toBeVisible({ timeout: 25000 });
  const receipt = page.getByTestId('fee-receipt').filter({ hasText: '₹1,000' });
  await expect(receipt).toBeVisible();
  // recordedAtLabel: academy time zone, "Sun 6 Dec, 09:30".
  const local = '[A-Z][a-z]{2} \\d{1,2} [A-Z][a-z]{2}, \\d\\d:\\d\\d';
  await expect(receipt.getByText(new RegExp('^Recorded ' + local + ' · by you$'))).toBeVisible();
  await expect(receipt.getByText(new RegExp('^Reversed ' + local + '\\. Reason: Synthetic QA correction'))).toBeVisible();
  await expect(page.getByText(/(Recorded|Reversed) \d{4}-\d\d-\d\dT/)).toHaveCount(0);
  await capture(page, 'Q20-P03', 'receipt-and-reversal-local-times');
});

test('Q20-P02 invoice UPI link amount equals the balance', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible({ timeout: 25000 });
  // core-fees-X-002 voided this month's invoice; an open next-month invoice carries a balance.
  await page.getByRole('button', { name: 'Create monthly invoices', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Monthly invoices', exact: true })).toBeVisible();
  await page.getByRole('button', { name: monthLabel(1), exact: true }).click();
  await expect(page.getByTestId('monthly-summary')).toContainText('1 invoice');
  await expect(page.getByTestId('monthly-summary')).toContainText('₹2,500');
  await page.getByRole('button', { name: 'Create these invoices', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm fee save', exact: true }).click();
  await expect(page.getByTestId('action-feedback')).toContainText('Invoice created.');
  await page.getByRole('button', { name: 'Open invoice for ' + studentName, exact: true }).click();
  const balanceText = page.getByText(/^Balance ₹[\d,]+$/).first();
  await expect(balanceText).toBeVisible({ timeout: 25000 });
  const balance = (await balanceText.innerText()).replace(/[^\d]/g, '');
  expect(balance).toBe('2500');
  // The UPI card amount is the server's payment target for this invoice.
  await expect(page.getByText('Pay by UPI · ₹2,500 due', { exact: true })).toBeVisible({ timeout: 25000 });
  await capture(page, 'Q20-P02', 'next-month-invoice-upi-card');
  const link = page.getByTestId('upi-link');
  if (await link.count() === 0) {
    await expect(page.getByText('Add your UPI id in payment details to show a link here.', { exact: true })).toBeVisible();
    // Saving a UPI id writes academy_payment_settings, which qa_cleanup_parent_plus_run does not delete yet:
    // the run's cleanup would fail and strand the run's data (same hold as coach-v5-upi-X-002).
    throw new Error('BLOCKED precondition: QA-DEF-301 (cleanup misses academy_payment_settings), so the run cannot save the UPI id the am= link needs. The card amount equals the balance (checked above).');
  }
  await expect(link).toContainText('am=' + balance + '.00');
});

test('Q20-P05 QA-DEF-2001 connected parent sees a Pay by UPI / I have paid control', async ({ page }) => {
  test.fail(true, 'QA-DEF-2001 (open): the parent app has no fee or UPI pay screen');
  await signIn(page, 'parent');
  await expect(page.getByText('Your coach is connected', { exact: true })).toBeVisible({ timeout: 25000 });
  await capture(page, 'Q20-P05', 'parent-home-connected');
  // The Q20-P02 next-month invoice is open for this child. "I have paid" also needs a coach UPI id (QA-DEF-301 hold).
  await expect(page.getByText(/Pay by UPI/).first()).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('button', { name: 'I have paid', exact: true })).toBeVisible();
});

test('Q20-P04 QA-DEF-2007 a future leave date is visible on the enrolment', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for ' + studentName, exact: true }).click();
  // Last day of next month: after today's classes and the next-month invoice, so no earlier journey changes.
  const leaveOn = lastDayOfMonth(1);
  await page.getByRole('button', { name: 'Leave ' + batchName, exact: true }).click();
  await page.getByLabel('Last class date in ' + batchName + ' (YYYY-MM-DD)', { exact: true }).fill(leaveOn);
  await capture(page, 'Q20-P04', 'leave-date-before-confirm');
  await page.getByRole('button', { name: 'Confirm leaving ' + batchName, exact: true }).click();
  await expect(page.getByText(studentName + ' will leave ' + batchName + ' after ' + leaveOn + '. Other batches are not affected.', { exact: true }).first()).toBeVisible({ timeout: 25000 });
  await page.reload();
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for ' + studentName, exact: true }).click();
  await expect(page.getByText(new RegExp('Leaves after ' + leaveOn + '$'))).toBeVisible({ timeout: 25000 });
  await capture(page, 'Q20-P04', 'future-leave-date-on-enrolment-after-reload');
});

// ---- Q3 lane: Coach Plus V5-V8 journeys (families, fees/UPI, growth, progress, reports) ----
// Expected results are taken from docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html
// (V.families, Fees plan/recon, V.more "New in v3", V.paths, V.cards, V.classpage, V.feetypes) and fixed before the first run.
async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'New in v3', exact: true })).toBeVisible({ timeout: 25000 });
}
async function openFeePlan(page: Page) {
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible({ timeout: 25000 });
  await page.getByRole('button', { name: 'Fee plan', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Payment details', exact: true })).toBeVisible({ timeout: 25000 });
}

test('coach-v5-families-X-001 coach opens Families connected from the menu (prototype V.families)', async ({ page }) => {
  await signIn(page, 'coach');
  await openMenu(page);
  await capture(page, 'coach-v5-families-X-001', 'menu-open');
  await page.getByRole('button', { name: 'Families', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Families connected', exact: true })).toBeVisible({ timeout: 25000 });
  await expect(page.getByText('could not be loaded', { exact: false })).toHaveCount(0);
  await capture(page, 'coach-v5-families-X-001', 'families-connected');
});

test('coach-v5-upi-X-001 invalid UPI id is refused before save (negative)', async ({ page }) => {
  await signIn(page, 'coach');
  await openFeePlan(page);
  await page.getByLabel('UPI id', { exact: true }).fill('not-a-upi-id');
  await page.getByLabel('Name families see', { exact: true }).fill('QA Coach ' + runId);
  await page.getByRole('button', { name: 'Save payment details', exact: true }).click();
  await expect(page.getByText('Enter a valid UPI id such as name@bank.', { exact: true })).toBeVisible();
  await capture(page, 'coach-v5-upi-X-001', 'invalid-upi-refused');
});

// Released by QA-DEF-301 (P102): the dev-only qa_cleanup_parent_plus_run now deletes academy_payment_settings and fee_plan_versions
// before the academy. Needs that function re-installed on parentplus-dev before the next hosted run (P28 go-ahead).
test('coach-v5-upi-X-002 coach saves a UPI id and it is still there after a reload (SC-028/029 precondition)', async ({ page }) => {
  await signIn(page, 'coach');
  await openFeePlan(page);
  const vpa = 'qa.coach' + runId.replace(/[^A-Za-z0-9]/g, '').slice(-8).toLowerCase() + '@okbank';
  await page.getByLabel('UPI id', { exact: true }).fill(vpa);
  await page.getByLabel('Name families see', { exact: true }).fill('QA Coach ' + runId.slice(-10));
  await page.getByRole('button', { name: 'Save payment details', exact: true }).click();
  await expect(page.getByText('Saved. Families see this name and UPI id when they pay.', { exact: true })).toBeVisible({ timeout: 25000 });
  await capture(page, 'coach-v5-upi-X-002', 'upi-saved');
  await page.reload();
  await openFeePlan(page);
  await expect(page.getByLabel('UPI id', { exact: true })).toHaveValue(vpa, { timeout: 25000 });
  await capture(page, 'coach-v5-upi-X-002', 'upi-kept-after-reload');
});

test('coach-v5-recon-X-001 coach opens monthly Reconciliation', async ({ page }) => {
  await signIn(page, 'coach');
  await page.getByRole('tab', { name: 'Fees', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fees', exact: true })).toBeVisible({ timeout: 25000 });
  await page.getByRole('button', { name: 'Reconciliation', exact: true }).click();
  await expect(page.getByRole('heading', { name: /^Reconciliation \d{4}-\d{2}/ })).toBeVisible({ timeout: 25000 });
  await expect(page.getByText('Reconciliation could not be loaded.', { exact: true })).toHaveCount(0);
  await capture(page, 'coach-v5-recon-X-001', 'reconciliation-month');
});

test('coach-v6-growth-X-001 Owner menu lists every New in v3 entry from the prototype', async ({ page }) => {
  await signIn(page, 'coach');
  await openMenu(page);
  for (const title of ['All coach journeys', 'My Teaching Path', 'Child cards', 'My Class Page', 'Waitlist and seats', 'My Week', 'Packs, terms, camps', 'Quick start']) {
    await expect(page.getByRole('button', { name: title, exact: true })).toBeVisible();
  }
  await capture(page, 'coach-v6-growth-X-001', 'new-in-v3-list');
});

test('coach-v6-classpage-X-001 Q25-MENU-01 My Class Page opens its own page (prototype V.classpage)', async ({ page }) => {
  await signIn(page, 'coach');
  await openMenu(page);
  await page.getByRole('button', { name: 'My Class Page', exact: true }).click();
  await expect(page.getByRole('heading', { name: /My Class Page/ })).toBeVisible({ timeout: 25000 });
  await expect(page.getByText('Your own page for WhatsApp. It is not a public directory.', { exact: true })).toBeVisible();
  await capture(page, 'coach-v6-classpage-X-001', 'class-page');
});

test('coach-v6-feetypes-X-001 QA-DEF-902 Packs, terms and camps opens its records page, not a general tab (prototype V.feetypes)', async ({ page }) => {
  await signIn(page, 'coach');
  await openMenu(page);
  await page.getByRole('button', { name: 'Packs, terms, camps', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Packs, terms and camps/ })).toBeVisible({ timeout: 25000 });
  await expect(page.getByRole('tab', { selected: true }), 'a v4 menu view is not one of the general tabs').toHaveCount(0);
  await capture(page, 'coach-v6-feetypes-X-001', 'fee-types');
});

test('coach-v7-paths-X-001 QA-DEF-902 My Teaching Path opens the per-batch path list, not a general tab (prototype V.paths)', async ({ page }) => {
  await signIn(page, 'coach');
  await openMenu(page);
  await page.getByRole('button', { name: 'My Teaching Path', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Teaching Path/ })).toBeVisible({ timeout: 25000 });
  await expect(page.getByRole('tab', { selected: true }), 'a v4 menu view is not one of the general tabs').toHaveCount(0);
  await capture(page, 'coach-v7-paths-X-001', 'teaching-path');
});

test('coach-v7-cards-X-001 QA-DEF-902 Child cards opens the monthly card list, not a general tab (prototype V.cards)', async ({ page }) => {
  await signIn(page, 'coach');
  await openMenu(page);
  await page.getByRole('button', { name: 'Child cards', exact: true }).click();
  await expect(page.getByRole('heading', { name: /child cards/i })).toBeVisible({ timeout: 25000 });
  await expect(page.getByRole('tab', { selected: true }), 'a v4 menu view is not one of the general tabs').toHaveCount(0);
  await capture(page, 'coach-v7-cards-X-001', 'child-cards');
});

// Q31: Q25-MENU-02 (was e2e/qa-hosted/q25-menu-v4-views.spec.ts): rows without a screen open an honest page with a way back.
test('coach-v6-notbuilt-X-001 Q25-MENU-02 Not built yet rows are honest pages with a way back', async ({ page }) => {
  await signIn(page, 'coach');
  await openMenu(page);
  for (const row of ['All coach journeys', 'Waitlist and seats', 'Activity history']) {
    await page.getByRole('button', { name: row, exact: true }).click();
    await expect(page.getByRole('heading', { name: row, exact: true })).toBeVisible({ timeout: 25000 });
    await expect(page.getByText('Not built yet', { exact: true })).toBeVisible();
    await expect(page.getByText('This part of Coach Plus V3 is planned but does not exist in the app yet. Nothing here is saved or sent.', { exact: true })).toBeVisible();
    await capture(page, 'coach-v6-notbuilt-X-001', 'not-built-' + row);
    await page.getByRole('button', { name: 'Back to the menu', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'New in v3', exact: true })).toBeVisible({ timeout: 25000 });
  }
});

test('coach-v8-reports-X-001 Reports opens from the menu without a load error', async ({ page }) => {
  await signIn(page, 'coach');
  await openMenu(page);
  await page.getByRole('button', { name: 'Reports', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Reports', exact: true })).toBeVisible({ timeout: 25000 });
  await capture(page, 'coach-v8-reports-X-001', 'reports');
});

// Q9 explore-then-pin (QA-DEF-201): the My week card must finish loading, not stay on "Loading your week…".
test('coach-v6-myweek-X-001 My week card finishes loading on Today within 15 s', async ({ page }) => {
  await signIn(page, 'coach');
  await expect(page.getByRole('heading', { name: 'My week', exact: true }).first()).toBeVisible({ timeout: 25000 });
  await capture(page, 'coach-v6-myweek-X-001', 'today-signed-in');
  await expect(page.getByText('Loading your week…', { exact: true })).toHaveCount(0, { timeout: 15000 });
  await capture(page, 'coach-v6-myweek-X-001', 'week-loaded');
});
