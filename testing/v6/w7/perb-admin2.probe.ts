// W7 lane PERB, part 10: the administrator adds a class and writes feedback.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, dump, signIn, watch } from './real';
const st = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/perb/state.json', 'utf8'));
test('admin adds a class, writes feedback', async ({ page: p }) => {
  const log = watch(p); let n = 0; const s = async (x: string, f: () => Promise<unknown>, w = 1300) => { try { await f(); } catch (e) { console.log('!!', x, String(e).slice(0, 180)); } await dump(p, `perb-h${++n}-${x}`, w); if (log.length) console.log('   E:', log.splice(0).join(' || ').slice(0, 500)); };
  await signIn(p, st.admin); await p.getByTestId('v6-today').waitFor();
  await s('review', async () => { await b(p, /Feedback$/).last().click(); await b(p, 'Whole group').click(); await p.getByLabel('Topic covered').fill('Shapes'); await b(p, 'Preview message').click(); });
  await s('approve', () => b(p, /^Approve/).click());
  await s('day', async () => { await b(p, /Classes$/).last().click(); await b(p, /^Fri 25/).click(); });
  await s('add', () => b(p, /Add a class/).click()); 
  await s('text', async () => { await b(p, '⌨ Text').click(); await p.getByLabel('Your schedule', { exact: true }).fill('Fri 10am Toddlers'); await b(p, 'Read my schedule').click(); });
  await s('confirm', () => b(p, /Confirm|^Add|^Save/).first().click(), 5000);
});
