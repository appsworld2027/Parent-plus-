// Lane RTT, round 13: the question about a name on the screens. Real local stack (18092) and V6 off (18093). Accounts from rtt_seed.py.
import { readFileSync } from 'node:fs';
import type { Browser, Locator, Page } from '@playwright/test';
import { b, signIn, sql, watch } from './real';
const D = '/tmp/claude-0/s/088294314898/scratchpad/';
export const S = D + 'shots/rtt/';
export type Seed = { owner: string; ac: string; coach: string; admin: string; pk: string; pa: string; pn: string; kids: Record<string, string>; b: string; a: string };
export const seed = (n: string): Seed => JSON.parse(readFileSync(`${D}rtt/${n}.json`, 'utf8'));
export const phone = async (br: Browser, more = {}) => { const p = await (await br.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true, timezoneId: 'Asia/Kolkata', ...more })).newPage(); p.setDefaultTimeout(6000); return p; };
export const text = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/ \| 🏠.*/, '');
export const say = (...x: unknown[]) => console.log('>>', ...x.map(v => typeof v === 'string' ? v : JSON.stringify(v)));
export const sheet = (p: Page) => p.getByTestId('v6-sheet').last();
export const seen = async (p: Page) => (await p.getByTestId('v6-sheet').count() ? '[SHEET] ' + (await sheet(p).innerText()).replace(/\s*\n\s*/g, ' | ') : await text(p));
/** One step: does it, takes the picture, prints what is on top and what the network refused. */
export const steps = (p: Page, pre: string, len = 600) => { const log = watch(p); return async (x: string, f: () => Promise<unknown> = async () => {}, wait = 600) => {
  try { await f(); } catch (e) { say('!!', x, String(e).split('\n')[0].slice(0, 160), String(e).match(/waiting for .*/)?.[0].slice(0, 130) ?? ''); }
  await p.waitForTimeout(wait); await p.screenshot({ path: `${S}${pre}-${x}.png` }); say(`## ${pre}-${x}: ${(await seen(p)).slice(0, len)}`); if (log.length) say('   E:', [...new Set(log.splice(0))].join(' || ').slice(0, 400)); }; };
export const into = async (p: Page, mail: string) => { await signIn(p, mail); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.waitForTimeout(1200); };
export const home = async (p: Page) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.waitForTimeout(1200); };
export const tab = (p: Page, x: string) => b(p, new RegExp(x + '$')).last().click();
export const msgs = (batch: string) => sql(`select left(body,70) from batch_announcements where batch_id='${batch}' order by created_at`);
export const notes = (ac: string) => sql(`select o.status, o.audience, left(o.note,75), (select string_agg(s.name,'+') from parent_feedback_handoffs h join students s on s.id=h.student_id where h.observation_id=o.id) from observations o where o.academy_id='${ac}' order by o.created_at`).map(x => x.replace(/\t/g, ' ; '));
export const main = (p: Page, n: string | RegExp): Locator => b(p, n).last();
