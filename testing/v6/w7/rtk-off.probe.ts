// Lane RTK (round 9): the same sports with V6 switched off (18093), and a plan with a roll or kick saved there, then opened in V6 before and after "no mats".
// EXPECTED (written first): nothing with rolls, kicks or wheels while age and kit are unknown; once the coach says there are no mats, a saved plan or approved month with them is not shown as today's lesson.
import { appendFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { b, sql } from './real';
import { oldSignIn } from './rtk-kit';
import { phone } from './rtc';
const D = '/tmp/claude-0/s/088294314898/scratchpad/shots/rtk/', LOG = '/tmp/claude-0/s/088294314898/scratchpad/rtk/off.txt';
const last = (k: string) => sql(`select email from auth.users where email like 'rtk-s-${k}my%' order by created_at desc limit 1`)[0];
const RISK = /\brolls?\b|\brolling\b|\blanding|\bland\b|\bkicks?\b|\bpunch\w*|break ?falls?|\bfall\w*|\bsun flow|salutation|\bskat(?:e|es)\b|\bglid\w*|\bwheels?\b|cartwheel|smash/ig;
const FOUR: Record<string, string> = { 'Sunshine Group': 'Gymnastics Sunshine', Toddlers: 'Karate Toddlers', 'Ages 6-8': 'Skating Ages 6-8', 'Ages 13+': 'Yoga Ages 13+' };
test('v6 off, four sports', async ({ browser }) => { test.setTimeout(118_000); const mail = process.env.RTK_MAIL!, ac = sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${mail}'`)[0]; for (const [x, y] of Object.entries(FOUR)) sql(`update batches set name='${y}' where academy_id='${ac}' and name='${x}'`);
  const p = await phone(browser), see = async (n: string) => { await p.waitForTimeout(600); await p.screenshot({ path: `${D}off-${n}.png`, fullPage: true }); const w = (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/^.*?☰ \| /, '').replace(/ \| Thoughtful teaching.*/, ''), vals = (await p.locator('input,textarea').evaluateAll(e => e.map(x => (x as HTMLInputElement).value))).join(' / '); appendFileSync(LOG, `## ${n} RISK=[${[...new Set((w + vals).match(RISK) ?? [])].join(',')}]: ${w.slice(0, 1500)} VALUES ${vals.slice(0, 900)}\n   C: ${(await p.locator('button,[role=button],[role=radio],[role=checkbox]').evaluateAll(e => e.map(x => x.getAttribute('aria-label') || x.textContent))).slice(3).join(' · ').slice(0, 900)}\n`); };
  const go = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { appendFileSync(LOG, `!! ${n} ${String(e).match(/waiting for .*/)?.[0].slice(0, 120) ?? e}\n`); } await see(n); }, back = async () => { await p.goto('http://127.0.0.1:18093/'); await p.waitForTimeout(2200); };
  await oldSignIn(p, mail); await see('today'); await go('plan', () => p.getByText(/Peek at your plan/).first().click());
  for (const n of Object.values(FOUR)) { await go(`plan ${n}`, () => b(p, n).first().click()); for (let i = 1; i < 4; i++) await go(`plan ${n} another ${i}`, () => b(p, 'Another idea').click()); }
  await back(); await go('try', () => p.getByText(/Suggested activity/).first().click()); await back(); await go('road', () => p.getByText(/Explore your next 4 weeks/).first().click()); });
