// Lane RUD (tenth batch before its merge): shared steps. Own accounts from rud_seed.py. Local only.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { b, home, main, say, sheet, sql, tab, text } from './rtz-kit';
export * from './rtz-kit';
export const R = '/tmp/claude-0/s/088294314898/scratchpad/rud/';
export type Mine = { owner: string; ac: string; coach: string; admin: string; pr: string; pm: string; kids: Record<string, string>; b: string; a: string; past: string; soon: string };
export const my = (n: string): Mine => JSON.parse(readFileSync(`${R}${n}.json`, 'utf8'));
export const pic = async (p: Page, n: string) => { await p.waitForTimeout(250); await p.screenshot({ path: `${R}shots/${n}.png` }); };
/** What families of a class got, in order. */
export const got = (batch: string) => sql(`select replace(body, chr(10), ' ') from batch_announcements where batch_id='${batch}' order by created_at`);
/** Its classes to come: day, time, state, told or not, families read "cancelled". */
export const state = (batch: string) => sql(`select to_char(starts_at at time zone 'Asia/Kolkata','Dy HH24:MI')||' '||status||' '||notice_state||case when cancel_told then ' read-off' else '' end from class_sessions where batch_id='${batch}' and starts_at>now()+interval '3 hours' order by starts_at`);
export const of = (batch: string, day: string) => state(batch).find(x => x.startsWith(day)) ?? '';
/** Classes, that day, that class: what its card says. */
export const day = async (p: Page, d: string, n = 'Beginners') => { await home(p); await tab(p, 'Classes'); await p.waitForTimeout(1100); await b(p, new RegExp('^' + d)).first().click(); await p.waitForTimeout(400); await b(p, new RegExp(n)).first().click(); await p.waitForTimeout(300); };
export const card = async (p: Page) => { const w = await text(p); return `[${w.match(/Parents have not been told[^|]*|Parents are told[^|]*/)?.[0].trim() ?? 'no line'} · Tell parents ${await b(p, /^Tell parents/).count()}${/cancelled/i.test(w) ? ' · CANCELLED seen' : ''}]`; };
export const openSheet = async (p: Page, re: RegExp) => { await b(p, re).first().click(); await p.waitForTimeout(450); };
export const cut = async (p: Page) => (await p.getByTestId('v6-sheet').count()) ? 'SHEET ' + (await sheet(p).innerText()).replace(/\s*\n\s*/g, ' | ').slice(-330) : 'closed';
/** Presses the main button; gives the toast, the sheet and the card at once, without leaving the page. */
export const go = async (p: Page, tag: string, re: RegExp, wait = 1700) => { await main(p, re).click(); const seen: string[] = []; for (let i = 0; i < wait; i += 200) { await p.waitForTimeout(200); const t = (await p.getByTestId('v6-toast').allInnerTexts()).join('/').trim(); if (t && !seen.includes(t)) seen.push(t); } await pic(p, tag); say(tag, 'toast', seen, '|', await cut(p), await card(p)); };
export const cancel = async (p: Page, tag: string, why = 'Hall is closed') => { await openSheet(p, /^Cancel/); await sheet(p).locator('input,textarea').first().fill(why); await p.waitForTimeout(250); await go(p, tag, /^Cancel/); };
export const back = async (p: Page, tag: string) => { await openSheet(p, /Put the class back/); say(tag, 'before:', await cut(p)); await go(p, tag, /^Put/); };
export const tell = async (p: Page, tag: string) => { await openSheet(p, /^Tell parents/); say(tag, 'before:', await cut(p)); await go(p, tag, /^Approve/); };
export const move = async (p: Page, tag: string, t: string) => { await openSheet(p, /^(Reschedule|Move)/); await p.getByLabel('New time').fill(t); await p.waitForTimeout(300); await go(p, tag, /^Move/); };
export const SEND = '**/rpc/send_batch_announcement*';
/** The server does it; only its answer is lost. */
export const lose = (p: Page, u: string) => p.route(u, async r => { if (r.request().method() === 'GET') return r.fallback(); await r.fetch().catch(() => {}); await r.abort(); });
/** The request itself never leaves. */
export const drop = (p: Page, u: string) => p.route(u, r => r.request().method() === 'GET' ? r.fallback() : r.abort());
