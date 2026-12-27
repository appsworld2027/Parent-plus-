// Lane SVA (batch 13 retest): the line "We could not check these names", class changes with a saved spelling, and refusals that show the word. Own accounts from sva_seed.py. Local only.
import { appendFileSync, readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { b, sql } from './real';
export { b, sql, signIn, watch } from './real';
export const OUT = '/tmp/w7/sva/shots/', LINE = /We could not check (these names|this name)[^|]*?(?:child’s page\.|$)/;
export type Main = { owner: string; ac: string; coach: string; pm: string; kids: Record<string, string>; b: string; a: string };
export const main = (n = 'main'): Main => JSON.parse(readFileSync(`/tmp/w7/sva/${n}.json`, 'utf8'));
export const say = (...x: unknown[]) => { const l = x.map(v => (typeof v === 'string' ? v : JSON.stringify(v))).join(' '); console.log('>>', l); appendFileSync(OUT + 'log.txt', l + '\n'); };
export const words = async (p: Page, n = 3000) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, n);
export const shot = (p: Page, n: string) => p.screenshot({ path: `${OUT}${n}.png` });
export const home = async (p: Page) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.waitForTimeout(500); };
export const tab = (p: Page, n: string) => p.getByTestId('v6-bottombar').getByRole('button', { name: new RegExp(n) }).click();
const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const dn = (n: number) => D[new Date(Date.now() + 330 * 60_000 + n * 86400_000).getUTCDay()];
/** Classes as the first screen after a fresh open, then the class of that day. */
export const day = async (p: Page, d: number, name: RegExp = /Beginners/, fresh = true) => { if (fresh) await home(p); await tab(p, 'Classes'); await p.waitForTimeout(700); await b(p, new RegExp('^' + dn(d))).first().click(); await p.waitForTimeout(400); await b(p, name).first().click(); await p.waitForTimeout(400); };
export const sheet = (p: Page) => p.getByTestId('v6-sheet');
export const sheetWords = async (p: Page, n = 700) => (await sheet(p).count()) ? 'SHEET ' + (await sheet(p).innerText()).replace(/\s*\n\s*/g, ' | ').slice(-n) : 'closed';
/** The line on the screen, or "no line", and whether it stands above or under the main button. */
export const line = async (p: Page, btn: RegExp) => { const l = p.getByText(LINE).last(); if (!await l.count()) return 'no line'; const a = await l.boundingBox(), m = await b(p, btn).last().boundingBox(); return `LINE ${a && m && a.y < m.y ? 'above' : 'under'}: ${await l.innerText()}`; };
export const spell = (m: Main, kid: string, written: string | null | undefined, script = 'devanagari') => { sql(`delete from coach_private.child_spellings where student_id='${m.kids[kid]}' and script='${script}'`); if (written !== undefined) sql(`begin; select set_config('request.jwt.claims',json_build_object('sub',(select id from auth.users where email='${m.owner}'),'role','authenticated')::text,true); set local role authenticated; select v6_save_child_spelling('${m.kids[kid]}','${kid}','${script}',${written === null ? 'null' : `'${written}'`}); commit`); };
export const spelt = (m: Main) => sql(`select s.name||' '||w.script||' '||coalesce(w.written,'(skipped)') from coach_private.child_spellings w join students s on s.id=w.student_id where s.academy_id='${m.ac}' order by 1`).join(', ');
export const cls = (m: Main) => sql(`select to_char(starts_at at time zone 'Asia/Kolkata','Dy HH24:MI')||' '||status||' '||notice_state||' '||coalesce(cancel_reason,'') from class_sessions where batch_id='${m.b}' order by starts_at`);
export const sent = (m: Main) => sql(`select (select count(*) from announcement_deliveries x where x.announcement_id=a.id)||'x '||replace(body,chr(10),' ') from batch_announcements a where academy_id='${m.ac}' order by created_at`);
export const press = async (p: Page, re: RegExp, ms = 9000) => { await b(p, re).last().click(); const seen: string[] = []; for (let i = 0; i < ms; i += 200) { await p.waitForTimeout(200); const t = (await p.getByTestId('v6-toast').allInnerTexts()).join('/').trim(); if (t && !seen.includes(t)) seen.push(t); if (i > 1400 && (!await sheet(p).count() || await b(p, re).last().isEnabled().catch(() => false))) break; } return `toast ${JSON.stringify(seen)} | ${await sheetWords(p, 420)}`; };
export const review = async (p: Page, who: string, text: string) => { await home(p); await tab(p, 'Feedback'); await p.waitForTimeout(600); await b(p, /Type$/).click(); await b(p, who).or(p.getByRole('radio', { name: who, exact: true })).first().click(); await p.getByLabel('Write feedback').fill(text); await b(p, 'Preview message').click(); await p.getByTestId('v6-review').waitFor(); await p.waitForTimeout(1300); };
export const openChild = async (p: Page, name: string) => { await home(p); await tab(p, 'Students'); await p.waitForTimeout(600); await p.getByText(name, { exact: true }).first().click(); await b(p, /Share feedback for/).waitFor(); await p.waitForTimeout(500); };
export const step = async (p: Page, n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 220), (await words(p, 3000)).slice(-500)); await shot(p, 'err-' + n); } };
/** One child's note, from the child's own screen. */
export const reviewChild = async (p: Page, who: string, text: string) => { await openChild(p, who); await b(p, /Share feedback for/).click(); await p.waitForTimeout(700); await b(p, /Type$/).click(); await p.getByLabel('Write feedback').fill(text); await b(p, 'Preview message').click(); await p.getByTestId('v6-review').waitFor(); await p.waitForTimeout(1300); };
