// Lane RTH, QA-DEF-13514: the published page of a handwriting coach, signed out.
import { test } from '@playwright/test';
import { b, signIn } from './real';
import { phone, say, shot } from './rth-kit';
import { readFileSync } from 'node:fs';
test('the page parents read', async ({ browser }) => { const h = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rth/subj.json', 'utf8')).hw, p = await phone(browser, { permissions: ['clipboard-read', 'clipboard-write'] }); await signIn(p, h.email); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); await b(p, /View Your Profile/).first().click(); await p.waitForTimeout(1800); const ref = /\/c\/([0-9a-z]{20,})/.exec(await p.locator('body').innerText())?.[1] ?? ''; const g = await phone(browser); await g.goto(`/c/${ref}`); await g.waitForTimeout(3000); const t = (await g.locator('body').innerText()).replace(/\s*\n\s*/g, ' | '); say('public', ref.length, t.slice(0, 350), '| drawing said', /drawing/i.test(t), 'title', await g.title()); await shot(g, 'subj-hw-public'); });
