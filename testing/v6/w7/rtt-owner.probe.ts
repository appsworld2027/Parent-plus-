// Lane RTT: the owner is asked about the words an invited coach saved; and words of an invited coach in small letters.
import { test } from '@playwright/test';
import { b } from './real';
import { home, into, main, notes, phone, say, seed, steps, tab } from './rtt-kit';
const v = seed('one'), db = () => say('   db', notes(v.ac).slice(-3));
test('invited, small letters', async ({ browser }) => { test.setTimeout(230_000); const p = await phone(browser), s = steps(p, 'sm', 420), other: string[] = [], tell: string[] = []; p.on('response', r => { void r.text().then(t => { if (/Zubin Vaz|Isha Pillai|Karthika Nair/.test(t)) other.push(r.url().replace(/^.*?\/\/[^/]+/, '').slice(0, 90)); if (/words_to_ask/.test(r.url())) tell.push(t); }).catch(() => {}); }); await into(p, v.coach);
  const form = async (who: string, words: string) => { await home(p); await tab(p, 'Feedback'); await p.waitForTimeout(1500); await p.getByRole('tab', { name: /Type/ }).or(p.getByRole('radio', { name: /Type/ })).or(b(p, /Type$/)).first().click(); await b(p, who).first().click(); await p.getByLabel('Write feedback').fill(words); await b(p, 'Preview message').click(); await p.waitForTimeout(500); }, go = main(p, /^Approve and save/);
  await s('ask', () => form('Whole group', 'Bring the zubinder drum')); await s('ask-save', () => go.click(), 1500); db(); await s('ask-no', () => b(p, 'No, an ordinary word').click()); await s('ask-done', () => go.click(), 1800); db(); say('other class', [...new Set(other)], 'words', tell); });
test('owner', async ({ browser }) => { test.setTimeout(150_000);
  const o = await phone(browser), q = steps(o, 'ow', 700); await into(o, v.owner); const send = main(o, 'Approve and send'), open = async () => { await home(o); await b(o, /Notifications/).first().click(); await o.waitForTimeout(1500); }; await q('bell', open); await q('open', () => o.getByText(/wait|approve|saved/i).first().click(), 1500);
  say('can send', await send.isEnabled().catch(() => 'none')); await q('yes', () => b(o, 'Yes').click()); say('can send', await send.isEnabled().catch(() => 'none'));
  await open(); await o.getByText(/wait|approve|saved/i).first().click(); await o.waitForTimeout(1200); await q('no', () => b(o, 'No, an ordinary word').click()); await q('sent', () => send.dblclick(), 2000); db();
  await o.context().setOffline(false); });
