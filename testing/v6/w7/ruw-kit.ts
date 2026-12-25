// Q301b (P301): whole weeks on the real local services with one clock for the browser and the database (stack/week-up.sh).
import { appendFileSync, writeFileSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
import { b, sql, watch } from './real';
export const OUT = process.env.Q301_OUT ?? '/tmp/claude-0/s/640307448195/scratchpad/week/', CLOCK = process.env.W7_CLOCK ?? '/var/lib/postgresql/w7clock';
export type Who = { page: Page; name: string; log: string[]; n: number };
let current = 0; const people: Who[] = [];
export async function person(browser: Browser, name: string): Promise<Who> { const page = await (await browser.newContext({ timezoneId: 'Asia/Kolkata', viewport: { width: 390, height: 812 } })).newPage(); if (current) await page.clock.install({ time: current }); const w = { page, name, log: watch(page), n: 0 }; people.push(w); return w; }
/** India time, for the database and for everybody's phone. */
export async function when(date: string, time: string) { current = Date.parse(`${date}T${time}:00+05:30`); writeFileSync(CLOCK, `+${Math.round((current - Date.now()) / 1000)}\n`); for (const w of people) await w.page.clock.setSystemTime(current); }
export const start = (date: string, time: string) => { current = Date.parse(`${date}T${time}:00+05:30`); writeFileSync(CLOCK, `+${Math.round((current - Date.now()) / 1000)}\n`); };
export const words = (p: Page, n = 1500) => p.evaluate(n => document.body.innerText.replace(/\s*\n\s*/g, ' | ').replace(/\| 🏠 \|.*Feedback/, '| NAV').slice(0, n), n);
export async function see(w: Who, step: string, wait = 700, n = 1500) { await w.page.waitForTimeout(wait); const file = `${w.name}-${String(++w.n).padStart(2, '0')}-${step}.png`; await w.page.screenshot({ path: OUT + file }); const o = { who: w.name, step, words: await words(w.page, n), log: w.log.splice(0).slice(0, 4) }; appendFileSync(`${OUT}week.jsonl`, JSON.stringify(o) + '\n'); return o.words; }
export async function act(w: Who, step: string, f: () => Promise<unknown>, wait?: number, n?: number) { try { await f(); } catch (e) { appendFileSync(`${OUT}week.jsonl`, JSON.stringify({ who: w.name, step, error: String(e).slice(0, 260) }) + '\n'); } return see(w, step, wait, n); }
export const db = (step: string, q: string) => appendFileSync(`${OUT}week.jsonl`, JSON.stringify({ who: 'DB', step, words: sql(q).join(' ; ').replace(/\t/g, ' ') }) + '\n');
export const tab = (p: Page, t: string) => p.getByRole('button', { name: new RegExp(`^${t}`) }).or(p.getByRole('tab', { name: new RegExp(`^${t}`) })).last().click();
export const open = async (w: Who) => { await w.page.goto('/'); await w.page.getByTestId('v6-today').waitFor({ timeout: 15000 }); await w.page.waitForFunction(() => !document.querySelector('[data-testid=v6-loading]'), null, { timeout: 9000 }).catch(() => undefined); };
/** Today, the bell, At a glance and Classes, as this person reads them now. */
export async function look(w: Who, day: string, more = true) { await act(w, `${day}-today`, () => open(w), 1200); if (!more) return; await act(w, `${day}-bell`, () => b(w.page, 'Notifications').click()); await act(w, `${day}-glance`, async () => { await tab(w.page, 'Today'); await b(w.page, /^Growth/).last().click(); await b(w.page, /at a glance/i).first().click(); }, 1100); await act(w, `${day}-classes`, () => tab(w.page, 'Classes')); await tab(w.page, 'Today').catch(() => undefined); }
/** Somebody whose phone stands in another country. */
export async function abroad(browser: Browser, name: string, timezoneId: string): Promise<Who> { const page = await (await browser.newContext({ timezoneId, viewport: { width: 390, height: 812 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage(); await page.clock.install({ time: current }); const w = { page, name, log: watch(page), n: 0 }; people.push(w); return w; }
