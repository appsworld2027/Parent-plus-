// Lane RTW, round 14: the repaired question about a name on the screens. Real local stack (18092) and V6 off (18093). Accounts from rtw_seed.py.
import { readFileSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
import { b, PASS, sql, watch } from './real';
import { home, main, phone as open, say, seen, tab } from './rtt-kit';
export * from './rtt-kit';
const D = '/tmp/claude-0/s/088294314898/scratchpad/';
export const S = D + 'shots/rtw/', OFF = 'http://127.0.0.1:18093';
export type Seed = { owner: string; ac: string; coach: string; pr: string; pm: string; po: string; kids: Record<string, string>; b: string; a: string };
export const seed = (n: string): Seed => JSON.parse(readFileSync(`${D}rtw/${n}.json`, 'utf8'));
export const steps = (p: Page, pre: string, len = 600) => { const log = watch(p); return async (x: string, f: () => Promise<unknown> = async () => {}, wait = 600) => {
  try { await f(); } catch (e) { say('!!', x, String(e).split('\n')[0].slice(0, 160), String(e).match(/waiting for .*/)?.[0].slice(0, 130) ?? ''); }
  await p.waitForTimeout(wait); await p.screenshot({ path: `${S}${pre}-${x}.png` }); if (len) say(`## ${pre}-${x}: ${(await seen(p)).slice(0, len)}`); if (log.length) say('   E:', [...new Set(log.splice(0))].join(' || ').slice(0, 300)); }; };
export const NO = /^No, not (a|another) child$/;
export const no = (p: Page) => p.getByRole('button', { name: NO }).first();
export const asks = async (p: Page) => (await p.locator('[role=alert]').allInnerTexts()).map(x => x.replace(/\s*\n\s*/g, ' | ')).filter(Boolean).join(' // ') || 'nothing asked';
/** Answers every open question with No; gives the words asked about, in order. */
export const allNo = async (p: Page) => { const w: string[] = []; for (let i = 0; i < 40 && await no(p).count(); i++) { w.push((await asks(p)).match(/“(.+?)”/)?.[1] ?? '?'); await no(p).click(); await p.waitForTimeout(250); } return w; };
export const form = async (p: Page, who: string, words: string) => { await home(p); await tab(p, 'Feedback'); await p.waitForTimeout(1500); await p.getByRole('tab', { name: /Type/ }).or(p.getByRole('radio', { name: /Type/ })).or(b(p, /Type$/)).first().click(); await b(p, who).first().click(); await p.getByLabel('Write feedback').fill(words); await b(p, 'Preview message').click(); await p.waitForTimeout(700); };
export const sheetFor = async (p: Page, name = 'Beginners') => { await home(p); await tab(p, 'Classes'); await p.waitForTimeout(1200); await b(p, new RegExp(name)).first().click(); await b(p, /Send broadcast message/).first().click(); await p.waitForTimeout(400); };
export const talkTo = async (p: Page, n: string) => { await home(p); await tab(p, 'Students'); await p.waitForTimeout(1200); await b(p, new RegExp('^' + n)).first().or(p.getByText(n, { exact: true }).first()).first().click(); await p.waitForTimeout(1200); await p.getByText(/Tap for messages|Updates you approve/).first().click(); await p.waitForTimeout(1200); };
export const letters = (ac: string) => sql(`select left(body,80) from family_messages where academy_id='${ac}' order by created_at`);
export const family = async (br: Browser, mail: string) => { const q = await open(br); await q.goto('/parent'); await q.getByLabel('Email address').first().fill(mail); await q.locator('input[type=password]').first().fill(PASS); await b(q, 'Sign in').click(); await b(q, 'Refresh family records').waitFor({ timeout: 15000 }); await q.waitForTimeout(2500); return q; };
export const enterOff = async (p: Page, mail: string) => { await p.goto(OFF + '/'); await p.locator('input:visible').first().fill(mail); await p.locator('input[type=password]').first().fill(PASS); await b(p, 'Sign in').last().click(); await p.waitForTimeout(4500); };
export const nav = (p: Page, n: string) => p.getByRole('tab', { name: new RegExp(n) }).or(p.getByRole('button', { name: new RegExp(`${n}$`) })).last();
export const press = (p: Page) => main(p, /^Approve and (send|save)/);
