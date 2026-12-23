// Lane RTC (round 6, retest): shared helpers of the rtc-* probes.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
import { b, PASS, sql, watch } from './real';
export const S = '/tmp/claude-0/s/088294314898/scratchpad/shots/rtc/', F = '/tmp/claude-0/s/088294314898/scratchpad/rtc/state.json';
export const st = (): Record<string, string> => existsSync(F) ? JSON.parse(readFileSync(F, 'utf8')) : {};
export const keep = (x: Record<string, string>) => writeFileSync(F, JSON.stringify({ ...st(), ...x }, null, 1));
export const phone = async (br: Browser, more = {}) => (await br.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true, ...more })).newPage();
export const text = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/ \| 🏠.*/, '');
/** Runs one step, takes the picture, prints the words above the bar, and what the network refused. */
export const steps = (p: Page, pre: string, len = 420) => { const log = watch(p); return async (x: string, f: () => Promise<unknown> = async () => {}, wait = 1000) => {
  try { await f(); } catch (e) { console.log('!!', x, String(e).split('\n')[0].slice(0, 160), String(e).match(/waiting for .*/)?.[0].slice(0, 130) ?? ''); }
  await p.waitForTimeout(wait); await p.screenshot({ path: `${S}${pre}-${x}.png` }); const sh = p.getByTestId('v6-sheet'), up = await sh.count() ? ' [SHEET ' + (await sh.last().innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 400) + ']' : ''; console.log(`## ${pre}-${x}: ${(await text(p)).slice(0, len)}${up}`); if (log.length) console.log('   E:', log.splice(0).join(' || ').slice(0, 400)); }; };
export const makeAccount = async (p: Page, email: string) => { if (!await p.getByLabel('Confirm password', { exact: true }).count()) await b(p, /^(Create account|Sign up|Get started.*|New here.*)$/).first().click(); await p.getByLabel('Email', { exact: true }).fill(email); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(p, 'Create account').click(); };
export const buttons = async (p: Page) => (await p.locator('button,[role=button],[role=radio],[role=checkbox],[role=switch]').evaluateAll(e => e.map(x => x.getAttribute('aria-label') || x.textContent))).join(' · ');
export const tab = (p: Page, x: string) => b(p, new RegExp(x + '$')).last().click();
export const menu = async (p: Page, x: string | RegExp) => { await b(p, 'Menu').first().click(); await b(p, x).last().click(); };
export const academyOf = (mail: string) => sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${mail}'`)[0];
export const one = (q: string) => sql(q)[0] ?? '';
export const home = async (p: Page) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1200); };
export const child = async (p: Page, n: string) => { await tab(p, 'Students'); await p.waitForTimeout(900); await b(p, new RegExp(`^${n}`)).first().or(p.getByText(n, { exact: true }).first()).first().click(); await p.waitForTimeout(900); };
export const enrol = (ac: string, n: string) => sql(`select b.name, e.starts_on, coalesce(e.ends_on::text,'-'), coalesce((select string_agg(p.paused_from||'..'||coalesce(p.paused_until::text,'open')||case when p.cancelled_at is null then '' else ' cancelled' end,',') from enrolment_pauses p where p.enrolment_id=e.id),'no pause') from enrolments e join batches b on b.id=e.batch_id join students s on s.id=e.student_id where e.academy_id='${ac}' and s.name='${n}' order by 1`).map(x => x.replace(/\t/g, ' ')).join(' ; ');
