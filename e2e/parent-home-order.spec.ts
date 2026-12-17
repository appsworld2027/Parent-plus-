// QA-PC-012 (PROVISIONAL, 7 Dec 2026): Parent Home puts "From coaches" and "Today's class" at the top and folds
// attendance and messages into one child card. All data fictional; backend simulated by e2e/support/parentBackend.ts.
import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from './support/parentBackend';

async function loginParent(page:Page){await page.goto('/parent');await expect(page.getByText('Welcome to Parent Plus',{exact:true})).toBeVisible();await page.getByLabel('Email address',{exact:true}).fill('coach@example.test');await page.getByLabel('Password',{exact:true}).fill('FictionalParentPassword123');await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByLabel('Your parent name',{exact:true})).toBeVisible();}
async function family(page:Page){await page.getByLabel('Your parent name',{exact:true}).fill('Fictional Parent');await page.getByLabel('Family name',{exact:true}).fill('Fictional Family');await page.getByRole('button',{name:'Create my family workspace',exact:true}).click();await page.getByRole('button',{name:'Add my first child',exact:true}).click();await page.getByLabel('Child name',{exact:true}).fill('Fictional Family Ria');await page.getByRole('button',{name:'Save child',exact:true}).click();await expect(page.getByRole('tab',{name:'Choose child Fictional Family Ria',exact:true})).toBeVisible();}
async function top(page:Page,text:string){const box=await page.getByText(text,{exact:true}).first().boundingBox();expect(box,`${text} is on screen`).not.toBeNull();return box!.y;}

test('QA-PC-012 From coaches and Today’s class come before the family plan band and week', async ({ page }) => {
  await parentBackend(page);
  await page.addInitScript(() => { (window as any).__signalFixture = { classToday: true, kind: null, changed_at: null, sends: [], fails: 0, failReads: false }; });
  await loginParent(page); await family(page);
  await expect(page.getByRole('button', { name: 'Running late', exact: true })).toBeVisible();
  const coaches = await top(page, 'From coaches'); const today = await top(page, 'Today’s class');
  const card = await page.getByRole('group', { name: 'Fictional Family Ria at a glance', exact: true }).boundingBox();
  const week = await top(page, 'This week'); const plan = await top(page, 'Make a little time together');
  expect(coaches).toBeLessThan(today);
  expect(today).toBeLessThan(card!.y);
  expect(card!.y).toBeLessThan(plan);
  expect(plan).toBeLessThan(week);
});

test('QA-PC-012 the child card shows an empty state before any coach connects', async ({ page }) => {
  await parentBackend(page);
  await loginParent(page); await family(page);
  const card = page.getByRole('group', { name: 'Fictional Family Ria at a glance', exact: true });
  await expect(card).toBeVisible();
  await expect(card.getByText('Attendance and coach messages appear here once a coach connects.', { exact: true })).toBeVisible();
});

// P28 review of #394 (low findings a, b, c).
test('QA-PC-012 with a coach connected, attendance, the camp notice and messages render inside the child card', async ({ page }) => {
  await parentBackend(page);
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const kids = (JSON.parse(sessionStorage.getItem('__fictional_parent') ?? '{}').children ?? []) as { id: string }[];
      const link = kids.length ? [{ id: 'link-1', academy_id: 'academy-1', student_id: 'student-1', child_id: kids[0].id, active: true, academy_name: 'Fictional Clay Studio', student_name: 'Ria (coach record)' }] : [];
      if (raw.includes('/parent_coach_links') || raw.includes('/rpc/get_parent_coach_connections')) return json(link);
      if (raw.includes('/workshop_notices')) return json([{ id: 'notice-1', academy_id: 'academy-1', student_id: 'student-1', workshop_id: 'camp-1', kind: 'cancelled', created_at: '2026-12-05T10:00:00Z' }]);
      if (raw.includes('/get_parent_attendance_sessions')) return json([]);
      return original(input, init);
    };
  });
  await loginParent(page); await family(page);
  const card = page.getByRole('group', { name: 'Fictional Family Ria at a glance', exact: true });
  await expect(card.getByRole('heading', { name: 'Class attendance', exact: true })).toBeVisible();
  await expect(card.getByText('Camp cancelled', { exact: true })).toBeVisible();
  await expect(card.getByRole('heading', { name: 'Messages with Fictional Clay Studio', exact: true })).toBeVisible();
  await expect(card.getByText('Attendance and coach messages appear here once a coach connects.', { exact: true })).toHaveCount(0);
});

test('QA-PC-012 Home section titles and the child card title are headings for screen readers', async ({ page }) => {
  await parentBackend(page);
  await loginParent(page); await family(page);
  for (const name of ['From coaches', 'Fictional Family Ria', 'This week', 'Coming up', 'Family to-dos'])
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
});

test('QA-PC-012 while Parent connections are paused the child card says so, not "once a coach connects"', async ({ page }) => {
  await parentBackend(page);
  await loginParent(page); await family(page);
  await page.evaluate(() => { const state = window.__parentFixture; state.identityMissing = true; sessionStorage.setItem('__fictional_parent', JSON.stringify(state)); });
  await page.reload();
  const card = page.getByRole('group', { name: 'Fictional Family Ria at a glance', exact: true });
  await expect(card.getByText('Attendance and coach messages are paused while Parent connections are unavailable.', { exact: true })).toBeVisible();
  await expect(card.getByText('Attendance and coach messages appear here once a coach connects.', { exact: true })).toHaveCount(0);
});
