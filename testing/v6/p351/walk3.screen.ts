// @ts-nocheck
// P351: lines 1 and 2: curriculum, class, plan and roadmap after a review; and a class that is running.
import { mkdirSync } from 'node:fs'; import { test } from '@playwright/test';
import { b, home, into, listen, phone, record, seen, sheet, sql, step, tab, world, OUT, sayer } from './real';
mkdirSync(`${OUT}/shots`, { recursive: true }); const say = sayer('walk3');
const names = p => p.getByRole('button').evaluateAll(l => l.map(e => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 70)));
test('running', async ({ browser }) => {
  const s = world('w4', "one(o,a,'-20 minutes')"), p = await phone(browser), errors = []; p.on('pageerror', e => errors.push(e.message)); await into(p, s.o.email); await step(p, 'w4-home'); console.log('HOME BUTTONS', (await names(p)).join(' ; '));
  const box = p.getByRole('checkbox').first(); if (await box.count()) { await box.click(); await p.waitForTimeout(900); say('02-1', 'the tick is in the database', sql(`select activity_name from class_activity_ticks where academy_id='${s.o.ac}'`).length === 1, sql(`select activity_name,activity_key from class_activity_ticks where academy_id='${s.o.ac}'`)); await home(p); say('02-1', 'and still there after a reload', await p.getByRole('checkbox').first().getAttribute('aria-checked') === 'true', ''); }
  const rec = p.getByRole('button', { name: /^Record.*(moment|while|in )/i }); console.log('REC', await rec.count()); if (await rec.count()) { await rec.first().click(); await step(p, 'w4-record'); console.log('SHEET', (await names(sheet(p))).join(' ; ')); }
  console.log('errors', errors);
});
