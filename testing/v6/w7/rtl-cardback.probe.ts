// Lane RTL: safety card typed and not saved, then Back.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn } from './real';
import { child, phone, steps } from './rtc';
const v = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtl/main.json', 'utf8'));
test('back', async ({ browser }) => { const p = await phone(browser), s = steps(p, '../rtl/cb', 500); await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1000); await child(p, 'Om'); await b(p, /Safety card/).click(); await p.waitForTimeout(1200); await p.getByRole('textbox').first().fill('Typed 90000 00077'); await s('asks', () => b(p, 'Back').first().click(), 800); });
