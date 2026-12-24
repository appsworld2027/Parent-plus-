// Lane RTF 6 and 2: old defects 13339, 13391, 13349, 13375 and the course of a dance class whose girls are called Rhythm, Star, Rose, Joy, Will, May.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, PASS, signIn, sql } from './real';
import { buttons, menu, phone, steps, tab, text } from './rtb';
const v = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtf/s3.json', 'utf8'));
test('old', async ({ browser }) => { test.setTimeout(300_000);
  const e = await phone(browser), se = steps(e, 'rtf-e', 500); await signIn(e, v.e); await e.waitForTimeout(3000); await se('fees', () => menu(e, /Fees/), 2000); console.log(await buttons(e)); await se('fees-kid', () => b(e, /^Tara/).first().click(), 1200); await e.close();
  const o = await phone(browser), s = steps(o, 'rtf-o', 600); await signIn(o, v.o); await o.waitForTimeout(3500); await s('today', undefined); console.log(await buttons(o)); await s('waiting', () => b(o, /waiting|Review|update/i).first().click(), 1500); console.log(await buttons(o));
  await s('all', () => b(o, 'Approve and send all').click(), 2500); if (await b(o, /Approve and send all|Yes/).count()) await s('all2', () => b(o, /Approve and send all|Yes/).last().click(), 2500); console.log('handoffs', sql(`select state,snapshot->>'note' from parent_feedback_handoffs where academy_id='${v.oac}'`));
  await o.goto('/'); await o.waitForTimeout(3000); await s('academy', () => menu(o, /Academy/), 2000); await s('staff', () => b(o, /^Meera Rao/).first().click(), 2000); console.log('ASSIST', (await text(o)).split('Assistants')[1]?.slice(0, 500));
  const n = await phone(browser), sn = steps(n, 'rtf-n', 420); await signIn(n, v.n); await n.waitForTimeout(3500); await sn('today'); await b(o, `Remove ${v.n}`).first().click(); await b(o, `Yes, remove ${v.n}`).click(); await o.waitForTimeout(1200);
  await sn('students', () => tab(n, 'Students'), 2500); await sn('classes', () => tab(n, 'Classes'), 2500); await sn('today2', () => tab(n, 'Today'), 2500); await sn('reload', () => n.reload(), 3500); const n2 = await phone(browser), s2 = steps(n2, 'rtf-n2', 300); await signIn(n2, v.n); await s2('signin', undefined, 3500); await n2.close();
  const f = await phone(browser), sf = steps(f, 'rtf-f', 600); await signIn(f, v.f); await f.waitForTimeout(3500); await sf('today'); console.log(await buttons(f)); await sf('road', () => b(f, /roadmap|4-Week|month of|four weeks/i).first().click(), 2500); await sf('use', () => b(f, 'Use this course').click(), 1200); await sf('approve', () => b(f, 'Approve and use it').click(), 3000);
  console.log('plan', sql(`select version, left(stages::text,400) from batch_teaching_paths where academy_id='${v.fac}'`));
  const p = await phone(browser); await p.goto('/parent'); await p.getByLabel('Email address').first().fill(v.pf); await p.locator('input[type=password]').first().fill(PASS); await b(p, 'Sign in').click(); await b(p, 'Refresh family records').waitFor(); await p.waitForTimeout(2500); console.log('family', (await text(p)).match(/Garba[\s\S]{0,400}/g)?.slice(-1)); });
