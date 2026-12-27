// Lane RTH, QA-DEF-13514: the coach's own subject on Today, the page preview, the poster and the public page parents read.
import { readFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, phone, say, shot, signIn } from './rth-kit';
import { home } from './rtc';
const R = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rth/subj.json', 'utf8')) as Record<string, { email: string; token: string | null }>;
const w = async (p: import('@playwright/test').Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/ \| 🏠.*/, '');
for (const k of Object.keys(R)) test(k, async ({ browser }) => {
  test.setTimeout(90_000); const p = await phone(browser); await signIn(p, R[k].email); await p.getByTestId('v6-today').waitFor(); await home(p); const all: string[] = []; const see = async (n: string) => { await p.waitForTimeout(900); const t = await w(p); all.push(t); await shot(p, `subj-${k}-${n}`); say(k, n, t.slice(0, n === 'today' ? 200 : 330), '| DRAWING said:', (t.match(/[^|]{0,30}drawing[^|]{0,30}/gi) ?? []).join(' ; ')); };
  await see('today'); await b(p, /View Your Profile/).first().click(); await see('page'); await home(p); await b(p, /^Growth/).last().click(); await b(p, /Marketing kit/).first().click(); await see('kit'); await p.getByText(/Poster/).first().click(); await see('poster');
  await home(p); await b(p, /^Growth/).last().click(); await b(p, /Marketing kit/).first().click(); await p.getByText(/WhatsApp/).first().click(); await see('whatsapp');
  if (R[k].token) { const g = await phone(browser); await g.goto(`/c/${R[k].token}`); await g.waitForTimeout(2500); say(k, 'public', (await w(g)).slice(0, 260)); await shot(g, `subj-${k}-public`); }
});
