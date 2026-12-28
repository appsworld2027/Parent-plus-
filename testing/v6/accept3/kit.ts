// P303: helpers of the acceptance checks. Everything goes to A3_OUT (a folder outside the repository); chosen pictures are copied into the lane by hand.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
import { b, onboard, PASS, signIn, sql, watch, type Coach } from '../w7/real';
export { b, onboard, PASS, signIn, sql, watch, type Coach };
export const OUT = process.env.A3_OUT!; mkdirSync(`${OUT}/shots`, { recursive: true });
export type Who = { email: string; id: string; ac: string };
/** Runs a Python snippet on seed.py; whatever it hands to `out(OUT, ...)` comes back. */
export function make<T = Record<string, Who & string>>(name: string, code: string): T { const f = `${OUT}/${name}.json`; execFileSync('python3', ['-c', `import sys; sys.path.insert(0,'testing/v6/accept3')\nfrom seed import *\nOUT=${JSON.stringify(f)}\n${code}`], { encoding: 'utf8' }); return JSON.parse(readFileSync(f, 'utf8')); }
export const phone = async (br: Browser, more = {}) => { const p = await (await br.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true, timezoneId: process.env.TZONE ?? 'Asia/Kolkata', ...more })).newPage(); p.setDefaultTimeout(6000); return p; };
export const into = async (p: Page, mail: string) => { await signIn(p, mail); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.waitForTimeout(1200); };
export const words = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ');
export const shot = (p: Page, n: string) => p.screenshot({ path: `${OUT}/shots/${n}.png` });
export const tab = (p: Page, n: string) => b(p, new RegExp(n + '$')).last().click();
/** One verdict line of a check; a false one does not stop the others. */
export function check(id: string, ok: boolean, saw: unknown) { const l = `${ok ? 'ok  ' : 'FAIL'} ${id}: ${(typeof saw === 'string' ? saw : JSON.stringify(saw)).slice(0, 700)}`; console.log(l); appendFileSync(`${OUT}/checks.log`, l + '\n'); return ok; }
