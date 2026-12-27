// Lane RTT: an invited coach writes, the owner is asked and sends; what the invited coach can learn; an administrator; the private conversation.
import { test } from '@playwright/test';
import { b } from './real';
import { home, into, main, notes, phone, say, seed, steps, tab } from './rtt-kit';
const v = seed('one'), db = () => say('   db', notes(v.ac).slice(-3));
test('invited then owner', async ({ browser }) => { test.setTimeout(230_000); const p = await phone(browser), s = steps(p, 'st', 420), other: string[] = [], tell: string[] = []; p.on('response', r => { void r.text().then(t => { if (/Zubin Vaz|Isha Pillai|Karthika Nair/.test(t)) other.push(r.url().replace(/^.*?\/\/[^/]+/, '').slice(0, 90)); if (/words_to_ask/.test(r.url())) tell.push(t); }).catch(() => {}); }); await into(p, v.coach);
  const form = async (who: string, words: string) => { await home(p); await tab(p, 'Feedback'); await p.waitForTimeout(1500); await p.getByRole('tab', { name: /Type/ }).or(p.getByRole('radio', { name: /Type/ })).or(b(p, /Type$/)).first().click(); await b(p, who).first().click(); await p.getByLabel('Write feedback').fill(words); await b(p, 'Preview message').click(); await p.waitForTimeout(500); };
  const go = main(p, /^Approve and save/), no = b(p, 'No, an ordinary word');
  await s('i-other', () => form('Whole group', 'Bring the Zubinder drum')); await s('i-other-save', () => go.click(), 1500); db(); await s('i-other-no', () => no.click()); await s('i-other-done', () => go.click(), 1800); db();
  await s('i-cert', () => form('Whole group', 'Zubin sang well')); await s('i-cert-save', () => go.click(), 1500); db();
  await s('i-own', () => form('Karthik Iyer', 'Karthik shared with Rohanbhai')); await s('i-own-no', () => no.click()); await s('i-own-save', () => go.click(), 1800); db(); say('names of other classes in answers', [...new Set(other)], 'words', tell);
  const o = await phone(browser), q = steps(o, 'st', 520); await into(o, v.owner); await q('o-today'); await q('o-open', () => b(o, /waiting|approve/i).first().click(), 1200); db();
  const send = main(o, 'Approve and send'); say('can send', await send.isEnabled().catch(() => 'none')); await q('o-yes', () => b(o, 'Yes').click()); say('can send', await send.isEnabled().catch(() => 'none')); await o.reload(); await q('o-reload', undefined, 2500);
  await q('o-open2', () => b(o, /waiting|approve/i).first().click(), 1200); await q('o-no', () => b(o, 'No, an ordinary word').click()); await q('o-sent', () => send.dblclick(), 2000); db(); });
test('admin', async ({ browser }) => { const p = await phone(browser), s = steps(p, 'ad', 600); await into(p, v.admin); await s('today'); await s('classes', async () => { await tab(p, 'Classes'); await p.waitForTimeout(1200); await b(p, /Beginners/).first().click(); }); await s('fb', () => tab(p, 'Feedback'), 1500); });
