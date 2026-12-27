// Lane SVB (names5 round): own accounts from svb_seed.py, own pictures; helpers of rvc-kit.ts. Local only.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { b, dayName, family, OFF, read, row, say, sql, type Kind, type Mine } from './rvc-kit';
export * from './rvc-kit';
export const Q = '/tmp/w7/svb/', V = process.env.SVB_V ?? 'a', D = Number(process.env.SVB_D ?? 1);
export const my = (n = V): Mine => JSON.parse(readFileSync(`${Q}${n}.json`, 'utf8'));
export const pic = async (p: Page, n: string) => { await p.waitForTimeout(200); await p.screenshot({ path: `${Q}shots/${n}.png` }); };
export const NM: Record<Kind, string> = { some: 'Beginners', none: 'Advanced', all: 'Juniors' };
/** The earlier Schedule (V6 off), loaded afresh, on a day. */
export const at = async (p: Page, d: number) => { await p.goto(OFF + '/'); await p.waitForTimeout(3000); await p.getByRole('tab', { name: /Schedule|Classes/ }).or(p.getByRole('button', { name: /(Schedule|Classes)$/ })).last().click(); await p.waitForTimeout(1800); const re = new RegExp('^' + dayName(d) + ', '); await b(p, re).or(p.getByRole('tab', { name: re })).first().click(); await p.waitForTimeout(900); };
export const near = async (p: Page) => ((await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').match(/[^|]*([Ff]amilies|[Nn]obody|on again|could not be sent|queued once|Restored)[^|]*/g) ?? ['nothing']).map(x => x.trim().slice(0, 110)).filter((x, i, a) => !/^Remind families/.test(x) && a.indexOf(x) === i).join(' // ') + ` · Send ${await b(p, /^Send notice/).count()} · Tell on again ${await b(p, /^Tell families the class/).count()}`;
export const it = async (p: Page, v: Mine, k: Kind, d: number, x: string) => { const n = await near(p); say(`${x}\n     class ${n}\n     db    ${row(v.ids[`${k}${d}`])}\n     read  ${JSON.stringify(read(v, k, d).map(m => m.replace(/Class update: |India time /g, '').slice(0, 75)))}`); };
export const cancel = async (p: Page, k: Kind) => { await b(p, new RegExp(`^Cancel class ${NM[k]}`)).first().click(); await p.waitForTimeout(400); await p.getByLabel(/[Rr]eason/).or(p.locator('input:visible,textarea:visible')).last().fill('Hall is closed'); await b(p, /^Confirm cancel/).last().click(); await p.waitForTimeout(2300); };
export const press = async (p: Page, re: RegExp, how: 'one' | 'two' = 'one', wait = 2300) => { const x = b(p, re).first(); if (how === 'two') await x.dblclick(); else await x.click(); await p.waitForTimeout(wait); };
export const restore = (p: Page, k: Kind) => press(p, new RegExp(`^Restore class ${NM[k]}`));
/** What a connected family has, newest first, read by its own account in the family app. */
export const lastWord = async (br: Parameters<typeof family>[0], mail: string, d: number, tag: string) => { const f = await family(br, mail), x = b(f, /See all|updates from/i); if (await x.count()) { await x.first().click(); await f.waitForTimeout(1500); } const hit = f.getByText(new RegExp(`^(Class update|Holiday).*${dayName(d)},? \\d+ Dec`)).first(); await hit.evaluate(e => e.scrollIntoView({ block: 'center' })).catch(() => say('not on this page')); await pic(f, tag); say('FAMILY reads, from the top:', (await f.locator('body').innerText()).split('\n').filter(y => new RegExp(`${dayName(d)},? \\d+ `).test(y)).map(y => y.slice(0, 150))); await f.context().close(); };
export const deliveries = (v: Mine, k: Kind) => sql(`select count(*) from batch_announcements where batch_id='${v[k]}'`)[0];
/** The database takes only so many messages to a class in an hour (54000). Clears that count for the own academy, so that a long chain can be walked in one go. */
export const unlimit = (v: Mine) => sql(`delete from public.broadcast_log where academy_id='${v.ac}' returning 1`).length;
/** Holidays, "Mark this day as a holiday", yes. */
export const holiday = async (p: Page, wait = 4000) => { if (!await b(p, 'Mark this day as a holiday').count()) await b(p, 'Holidays').first().click(); await p.waitForTimeout(500); await b(p, 'Mark this day as a holiday').click(); await p.waitForTimeout(1000); await b(p, 'Cancel classes').first().click(); await p.waitForTimeout(wait); };
/** The message, or the way back to a class, in the middle of the picture. */
export const centre = (p: Page, re: RegExp) => p.getByText(re).first().evaluate(e => e.scrollIntoView({ block: 'center' })).catch(() => say('not on screen', String(re)));
