// Keyboard only: the order Tab goes, whether focus can be seen, and focus into, inside and out of every sheet. Live messages.
import { appendFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { b } from './real';
import { OUT, SCREENS, axe, prepare, reached } from './a11y-kit';
import * as CL from '../classesFixture';
import * as W6 from '../w6-support';
const say = (o: object) => { appendFileSync(`${OUT}keys.jsonl`, JSON.stringify(o) + '\n'); console.log(JSON.stringify(o).slice(0, 900)); };
const at = (p: Page) => p.evaluate(() => { const e = document.activeElement as HTMLElement | null; if (!e || e === document.body) return 'BODY'; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return `${(e.getAttribute('aria-label') || e.textContent || (e as any).placeholder || e.tagName).trim().slice(0, 34)}${e.closest('[data-testid=v6-sheet]') ? ' [sheet]' : ''}@${Math.round(r.y)} ${s.outlineStyle === 'none' || s.outlineWidth === '0px' ? 'NO-RING' : 'ring'}`; });
const opener = (n: number) => SCREENS.find(x => x[0] === n)!;
for (const n of (process.env.TABS ?? '3,15,21,24,28,47,54').split(',').map(Number)) test(`order ${n}`, async ({ page }) => {
  const [, id, open] = opener(n); await prepare(page); await open(page, {}); await reached(page, id); await page.evaluate(() => (document.activeElement as HTMLElement)?.blur()); const seen: string[] = [];
  for (let i = 0; i < 45; i++) { await page.keyboard.press('Tab'); const x = await at(page); if (i > 2 && x === seen[0]) break; seen.push(x); if (i === 3) await page.screenshot({ path: `${OUT}keys-${n}.png` }); } say({ n, id, stops: seen.length, seen });
});
type S = [string, (p: Page) => Promise<unknown>, (p: Page) => ReturnType<typeof b>];
const day = async (p: Page) => { await CL.open(p, {}); await CL.toClasses(p); await CL.press(p, /, Beginners,/); };
const SHEETS: S[] = [
  ['cancel the class', day, p => b(p, /Cancel the class/)], ['reschedule', day, p => b(p, /Reschedule/)], ['broadcast', day, p => b(p, /Send broadcast/)],
  ['connect parent', async p => { await opener(27)[2](p, {}); await reached(p, 'student'); }, p => b(p, /^Connect .*parent/)],
  ['use this course', async p => { await CL.open(p, { data: { ...CL.week('drawing'), batch_teaching_paths: [] } }); await p.getByRole('button', { name: /Open →|Explore →/ }).first().click(); await reached(p, 'roadmap'); }, p => b(p, 'Use this course')],
  ['reply to enquiry', async p => { await opener(45)[2](p, {}); await reached(p, 'inbox'); }, p => b(p, /^Reply/).first()],
  ['leave without saving', async p => { await opener(26)[2](p, {}); await reached(p, 'addstudents'); await p.getByLabel('Student names').fill('Somebody'); }, p => b(p, 'Back')],
];
for (const [name, ready, press] of SHEETS) test(`sheet ${name}`, async ({ page }) => {
  await prepare(page); await ready(page); await page.waitForTimeout(400); const x = press(page); await x.focus(); await page.keyboard.press('Enter'); await page.getByTestId('v6-sheet').waitFor(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}sheet-${name.replace(/ /g, '-')}.png` });
  const first = await at(page), role = await page.getByTestId('v6-sheet').evaluate(e => `${e.getAttribute('role')}|${e.getAttribute('aria-label')}|modal=${e.getAttribute('aria-modal')}`), run: string[] = []; for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); run.push(await at(page)); }
  const bad = (await axe(page)).bad.filter(v => !/region|landmark|heading-one/.test(v.id)).map(v => `${v.id}: ${v.at[0]}`); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  say({ sheet: name, first, role, left: run.filter(r => !r.includes('[sheet]')), run: run.slice(0, 6), escape: (await page.getByTestId('v6-sheet').count()) === 0 ? 'closed' : 'STAYED', back: await at(page), bad });
});
test('messages are announced', async ({ page }) => {
  await prepare(page); await CL.open(page, {}); await CL.press(page, 'Explore Class Activities', 'ideas'); await page.getByText('A calm closing ritual', { exact: true }).click(); await page.waitForTimeout(300);
  const live = () => page.evaluate(() => [...document.querySelectorAll('[aria-live],[role=alert],[role=status]')].map(e => `${e.getAttribute('role') ?? ''}/${e.getAttribute('aria-live') ?? ''}: ${e.textContent!.slice(0, 70)}`)); say({ message: 'toast', live: await live() });
  await prepare(page); });
test('form errors are announced: parent enquiry, account', async ({ page }) => {
  await prepare(page); await opener(54)[2](page, {}); await reached(page, 'par_enq'); await b(page, 'Send to the coach').click(); await page.waitForTimeout(500); say({ message: 'enquiry error', f: await at(page), live: await page.evaluate(() => [...document.querySelectorAll('[aria-live],[role=alert],[role=status]')].map(e => `${e.getAttribute('role') ?? ''}/${e.getAttribute('aria-live') ?? ''}: ${e.textContent!.slice(0, 90)}`)), words: await page.evaluate(() => document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 500)), invalid: await page.locator('[aria-invalid=true]').count() }); await page.screenshot({ path: `${OUT}enq-error.png` });
});
test('Escape and Back by keyboard; focus after a screen change', async ({ page }) => {
  await prepare(page); await W6.openToday(page); const g = b(page, 'Menu'); await g.focus(); await page.keyboard.press('Enter'); await page.getByTestId('v6-menu').waitFor(); await page.waitForTimeout(400); const after = await at(page); await page.keyboard.press('Tab'); say({ change: 'Today to Menu', focus: after, nextTab: await at(page), title: await page.title() });
});
