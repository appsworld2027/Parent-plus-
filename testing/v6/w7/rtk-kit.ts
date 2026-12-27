// Lane RTK (round 9): shared helpers of the rtk-card probes. The V6 safety card has no door in this commit; `v6card` points the unused Families line of a child at it, in the page file on its way to the browser. `old` is the roster screen of the app with V6 off.
import { appendFileSync, readFileSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
import { b, PASS, signIn, sql, watch } from './real';
const R = '/tmp/claude-0/s/088294314898/scratchpad/';
export const st = JSON.parse(readFileSync(R + 'rtk/state.json', 'utf8')) as { owner: string; ac: string; coach: string; kids: Record<string, string> };
export const say = (...a: unknown[]) => { const t = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); console.log(t.slice(0, 900)); appendFileSync(`${R}rtk/${process.env.RTK_LOG ?? 'log'}.txt`, t + '\n'); };
export const phone = async (br: Browser, more = {}) => { const p = await (await br.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true, ...more })).newPage(); p.setDefaultTimeout(8000); return p; };
export const db = (kid: string) => sql(`select emergency_contact,pickup from student_safety_cards where student_id='${st.kids[kid]}'`).join('|').replace(/\t/g, ' / ') || 'NO CARD';
export const shot = (p: Page, n: string) => p.screenshot({ path: `${R}shots/rtk/${n}.png` });
export type Way = 'v6' | 'old';
export const ORIGIN = { v6: 'http://127.0.0.1:18092', old: 'http://127.0.0.1:18093' };
export async function openCard(p: Page, way: Way, kid: string, email = st.owner) {
  if (way === 'v6') { if (process.env.OLDBUILD) throw new Error('V6 off only');
    await p.route(/_expo\/static\/js\/web\/index-.*\.js/, async r => { const x = await r.fetch(), t = await x.text(), u = t.replace(/if\('families'===(\w+)\)return\(0,(\w+)\.jsx\)\((\w+)\.Families,\{onBack:(\w+)\}\)/, "if('families'===$1)return(0,$2.jsx)($3.SafetyNote,{student:ue.id,name:ue.name,onBack:$4})"); if (u === t) say('!! door not swapped'); await r.fulfill({ response: x, body: u }); });
    await p.goto(ORIGIN.v6); await b(p, 'I already have an account').click(); await p.getByLabel('Email', { exact: true }).fill(email); await p.getByLabel('Password', { exact: true }).fill(PASS); await b(p, 'Sign in').click(); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(800);
    await b(p, /Students$/).last().click(); await p.waitForTimeout(900); await b(p, new RegExp(`^${kid}`)).first().click(); await p.waitForTimeout(700); await b(p, /Families connected/).click(); await p.getByTestId('v6-safety-card').waitFor(); await p.waitForTimeout(1000);
  } else { await oldSignIn(p, email); await oldChild(p, kid); }
}
export async function oldSignIn(p: Page, email: string) { await p.goto(ORIGIN.old); await p.waitForTimeout(1200); if (await b(p, /already have an account/i).count()) await b(p, /already have an account/i).first().click(); await p.getByLabel(/^Email/).first().fill(email); await p.getByLabel(/^Password/).first().fill(PASS); await b(p, /^(Sign in|Log in)$/).last().click(); await p.waitForTimeout(3500); }
export async function oldChild(p: Page, kid: string) { await p.getByRole('tab', { name: 'Students' }).click(); await p.waitForTimeout(1800); await b(p, new RegExp(kid)).first().click(); await p.getByLabel('Emergency contact', { exact: true }).waitFor(); await p.waitForTimeout(900); }
export const box = (p: Page, n: 0 | 1) => p.getByLabel(n ? 'Who may pick up' : 'Emergency contact', { exact: true });
export const save = (p: Page) => b(p, 'Save safety card');
/** The words under and in the card. */
export const words = async (p: Page, way: Way) => { const all = (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | '), i = all.indexOf('Private to you. Use only'); return `[${await box(p, 0).inputValue()}] [${await box(p, 1).inputValue()}] ` + all.slice(i, i + (way === 'v6' ? 700 : 520)); };
export { b, sql, watch, signIn };
