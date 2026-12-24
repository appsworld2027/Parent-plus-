// Lane RVC (eleventh batch): what the class says, what the database holds and what families read, side by side. Own accounts from rvc_seed.py. Local only.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { b, home, main, say, sheet, sql, tab, text } from './rtz-kit';
export * from './rtz-kit';
export const R = '/tmp/w7/rvc/';
export type Kind = 'some' | 'none' | 'all';
export type Mine = { owner: string; ac: string; coach: string; admin: string; pr: string; pt: string; kids: Record<string, string>; ids: Record<string, string> } & Record<Kind, string>;
export const NAME: Record<Kind, string> = { some: 'Beginners', none: 'Advanced', all: 'Juniors' };
export const my = (n: string): Mine => JSON.parse(readFileSync(`${R}${n}.json`, 'utf8'));
export const pic = async (p: Page, n: string) => { await p.waitForTimeout(200); await p.screenshot({ path: `${R}shots/${n}.png` }); };
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const dayName = (n: number) => DAYS[new Date(Date.now() + 330 * 60_000 + n * 86400_000).getUTCDay()];
/** The class in the database: status, time, told or not, families last read "cancelled". */
export const row = (id: string) => sql(`select status||' '||to_char(starts_at at time zone 'Asia/Kolkata','HH24:MI')||' '||notice_state||case when cancel_told then ' cancel_told' else '' end from class_sessions where id='${id}'`)[0];
/** Messages of a class that name this day, in order, each with how many children it reached. */
export const read = (v: Mine, k: Kind, d: number) => sql(`select (select count(*) from announcement_deliveries x where x.announcement_id=a.id)||'x '||replace(body,chr(10),' ') from batch_announcements a where batch_id='${v[k]}' and body like '%${dayName(d)} %' order by created_at`);
export const day = async (p: Page, k: Kind, d: number, fresh = true) => { if (fresh) { await home(p); await tab(p, 'Classes'); await p.waitForTimeout(900); } await b(p, new RegExp('^' + dayName(d))).first().click(); await p.waitForTimeout(400); await b(p, new RegExp(NAME[k])).first().click(); await p.waitForTimeout(300); };
export const card = async (p: Page) => { const w = await text(p); return `[${w.match(/Parents have not been told[^|]*|Parents are told[^|]*/)?.[0].trim() ?? 'no line'} · Tell parents ${await b(p, /^Tell parents/).count()}]`; };
export const cut = async (p: Page) => (await p.getByTestId('v6-sheet').count()) ? 'SHEET ' + (await sheet(p).innerText()).replace(/\s*\n\s*/g, ' | ').slice(-300) : 'closed';
export const openSheet = async (p: Page, re: RegExp) => { await b(p, re).first().click(); await p.waitForTimeout(400); };
/** Presses the main button and gathers every toast while it waits for the sheet to close (or `wait`). */
export const go = async (p: Page, tag: string, re: RegExp, wait = 9000, twice = false) => { if (twice) await main(p, re).dblclick(); else await main(p, re).click(); const seen: string[] = []; let shut = 0; for (let i = 0; i < wait; i += 200) { await p.waitForTimeout(200); const t = (await p.getByTestId('v6-toast').allInnerTexts()).join('/').trim(); if (t && !seen.includes(t)) seen.push(t); if (!await p.getByTestId('v6-sheet').count()) { if (shut++ > 5) break; } else if (await main(p, re).isEnabled().catch(() => false) && i > 1500) break; } await pic(p, tag); return `toast ${JSON.stringify(seen)} | ${await cut(p)} ${await card(p)}`; };
export const fill = async (p: Page, act: Act) => { if (act === 'cancel') { await openSheet(p, /^Cancel/); await sheet(p).locator('input,textarea').first().fill('Hall is closed'); } else if (act === 'move') { await openSheet(p, /^(Reschedule|Move)/); await p.getByLabel('New time').fill('6:15 PM'); } else await openSheet(p, act === 'back' ? /Put the class back/ : /^Tell parents/); await p.waitForTimeout(250); };
export type Act = 'cancel' | 'move' | 'back' | 'tell';
export const YES: Record<Act, RegExp> = { cancel: /^Cancel/, move: /^Move/, back: /^Put/, tell: /^Approve/ };
export const act = async (p: Page, tag: string, a: Act, wait?: number, twice?: boolean) => { await fill(p, a); return go(p, tag, YES[a], wait, twice); };
export const TELL = '**/rpc/tell_class_families*', CHANGE: Record<Act, string> = { cancel: '**/rpc/cancel_class*', move: '**/rpc/move_class*', back: '**/rpc/save_class_session*', tell: TELL };
export type Fault = 'answer' | 'request' | 'slow' | 'e500';
/** answer: done, answer lost. request: never leaves. slow: answered after 12 s. e500: a server fault, nothing done. */
export const break_ = (p: Page, u: string, f: Fault) => p.route(u, async r => { if (r.request().method() !== 'POST') return r.fallback(); if (f === 'request') return r.abort(); if (f === 'e500') return r.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"Fictional outage"}' }); const a = await r.fetch().catch(() => null); if (f === 'answer' || !a) return r.abort(); await new Promise(z => setTimeout(z, 12_000)); await r.fulfill({ response: a }).catch(() => {}); });
/** The three things side by side. */
export const three = async (p: Page, v: Mine, k: Kind, d: number, tag: string, what: string) => { const id = v.ids[`${k}${d}`]; say(`${tag}: ${what}\n     class ${await card(p)}\n     db    ${row(id)}\n     read  ${JSON.stringify(read(v, k, d))}`); };
