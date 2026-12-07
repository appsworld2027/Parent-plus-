// QA-PC-012 (PROVISIONAL, 7 Dec 2026): Parent Home puts "From coaches" and "Today's class" at the top and folds
// attendance and messages into one child card. All data fictional; backend simulated by e2e/support/parentBackend.ts.
import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from './support/parentBackend';

async function loginParent(page:Page){await page.goto('/parent');await expect(page.getByText('YOUR FAMILY WORKSPACE',{exact:true})).toBeVisible();await page.getByLabel('Email address',{exact:true}).fill('coach@example.test');await page.getByLabel('Password',{exact:true}).fill('FictionalParentPassword123');await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByLabel('Your parent name',{exact:true})).toBeVisible();}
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
