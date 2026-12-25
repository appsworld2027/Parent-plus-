// Lane SXB: "How do you write it in your language?" on the real local services. Fictional data only.
import type { Page } from '@playwright/test';
import { appendFileSync } from 'node:fs';
import { b, onboard, sql } from './real';
export const OUT = '/tmp/w7/sxb/shots/';
export const words = async (p: Page, n = 700) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, n);
export const say = (...x: unknown[]) => { const l = x.map(v => (typeof v === 'string' ? v : JSON.stringify(v))).join(' '); console.log('>>', l); appendFileSync(OUT + 'log.txt', l + '\n'); };
export const mail = (k: string) => `sxb-${k}${Date.now().toString(36)}@example.test`;
export const shot = (p: Page, n: string) => p.screenshot({ path: `${OUT}${n}.png` });
export const home = async (p: Page) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 20000 }); await p.waitForTimeout(700); };
export const tab = (p: Page, n: string) => b(p, new RegExp(`${n}$`)).last().click();
export const academyOf = (email: string) => sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0];
export const spelt = (a: string) => sql(`select s.name, w.script, coalesce(w.written,'(skipped)') from coach_private.child_spellings w join students s on s.id=w.student_id where s.academy_id='${a}' order by 1,2`).map(x => x.replace(/\t/g, ' ')).join(', ');
export const start = async (p: Page, email: string, week = 'Mon Tue Wed Thu Fri Sat Sun 6pm Beginners') => { await onboard(p, { email, name: 'Ananya Rao', gender: 'Female', week }); return academyOf(email); };
export const ask = /^How do you write (.+) in (your language|English letters)\?$/;
/** The question on the screen, with its answers. */
export const question = async (p: Page) => { const q = p.getByText(ask).first(); if (!await q.count()) return ''; const row = q.locator('xpath=..'); return (await q.innerText()) + ' => ' + (await row.getByRole('button').allInnerTexts()).join(' / '); };
export const openAdd = async (p: Page) => { await home(p); await tab(p, 'Students'); await p.waitForTimeout(700); await b(p, /Add/).first().click(); await p.getByLabel('Student names').waitFor(); };
export const add = async (p: Page, names: string[]) => { await openAdd(p); await p.getByLabel('Student names').fill(names.join('\n')); await p.waitForTimeout(2200); };
export const addNow = async (p: Page) => { await b(p, 'Add these students').click(); await p.waitForTimeout(2200); };
export const openChild = async (p: Page, name: string) => { await home(p); await tab(p, 'Students'); await p.waitForTimeout(700); await p.getByText(name, { exact: true }).first().click(); await b(p, new RegExp(`Share feedback for`)).waitFor(); await p.waitForTimeout(500); };
/** A class message, written and approved as a coach does it. Returns what the screen said. */
export const openClass = async (p: Page, name = 'Beginners') => { await home(p); await tab(p, 'Classes'); await p.waitForTimeout(700); await p.getByRole('button', { name: new RegExp(name) }).first().click(); await p.waitForTimeout(700); };
export const broadcast = async (p: Page, text: string) => { await openClass(p); await b(p, /Send broadcast message/).click(); await p.getByLabel('Your message').fill(text); await p.waitForTimeout(400); const s = b(p, 'Approve and send'), off = await s.isDisabled(); if (!off) { await s.click(); await p.waitForTimeout(1500); } return { off, screen: await words(p, 1500) }; };
export const review = async (p: Page, who: string, text: string) => { await home(p); await tab(p, 'Feedback'); await p.waitForTimeout(700); await b(p, /Type$/).click(); await b(p, who).or(p.getByRole('radio', { name: who, exact: true })).first().click(); await p.getByLabel('Write feedback').fill(text); await b(p, 'Preview message').click(); await p.waitForTimeout(1800); return words(p, 1500); };
