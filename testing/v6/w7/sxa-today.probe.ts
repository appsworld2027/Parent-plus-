// Lane SXA 1 (QA-DEF-13780). Expected, written first: with the spellings 2 s late, 6 s late, failing or refused with 500, Today's "Approve and send all" never sends a note that names a child whose spelling is unanswered, skipped or saved without Review (which says so) or a refusal;
// harmless words with the names known still go with one tap, once. Local only.
import { test } from '@playwright/test';
import * as k from './sxa-kit';
const { b, say } = k, m = k.main(), J = 'जस्टिन ने आज सबसे अच्छा गाया', OK = 'आज सबने अच्छा गाया', EN = 'Lovely singing by all today', PART = process.env.PART ?? 'a';
test('today', async ({ page: p }) => {
  test.setTimeout(550_000); p.setDefaultTimeout(8000); k.sql(`update batches set name='Beginners' where id='${m.b}'`);
  for (const [n, w] of [['Balwinder', 'बलविंदर'], ['Meera', 'मीरा'], ['Kabir', 'कबीर'], ['Zubin', 'ज़ुबिन']] as const) k.spell(m, n, w);
  await k.signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); say('==== TODAY', PART);
  const one = async (tag: string, o: { net: k.Net; state: 'open' | 'skip' | 'saved'; text: string; kid?: string; voice?: boolean; wait?: number; press?: 'twice' | 'single' }) => k.step(p, tag, async () => {
    k.clear(m); k.spell(m, 'Justin', undefined); if (o.voice) k.voiced(m, o.text, o.kid); else k.waits(m, o.text, o.kid); k.spell(m, 'Justin', o.state === 'open' ? undefined : o.state === 'skip' ? null : 'जस्टिन');
    const before = k.family(m).length; await k.net(p, o.net); await p.goto('/'); const btn = o.press === 'single' ? p.getByText(/one by one/i).first() : b(p, /Approve and send/).first(); await btn.waitFor({ timeout: 25000 }); await p.waitForTimeout(o.wait ?? 1500);
    const t0 = Date.now(); if (o.press === 'twice') await btn.dblclick(); else await btn.click(); let at = 'TODAY'; for (let i = 0; i < 45 && (at = await k.where(p)) === 'TODAY'; i++) await p.waitForTimeout(200); const ms = Date.now() - t0; await p.waitForTimeout(300); await k.shot(p, `today-${tag}`);
    const first = await k.says(p, /^Approve and send/); await p.waitForTimeout(o.net === 'slow6' || o.net === 'slow2' ? 6000 : 1500); const later = at === 'REVIEW' ? await k.says(p, /^Approve and send/) : ''; await k.shot(p, `today-${tag}-later`);
    say(tag, JSON.stringify(o), `=> ${at} after ${ms} ms | ${first} | later: ${later} | rows to families: ${k.family(m).slice(before).join(' / ') || 'none'} | toast ${(await p.getByTestId('v6-toast').allInnerTexts()).join('/')}`); await k.net(p, 'fast');
  });
  if (PART.includes('a')) for (const net of ['slow2', 'slow6', 'drop', 'e500'] as const) for (const state of ['open', 'skip', 'saved'] as const) await one(`${net}-${state}`, { net, state, text: J });
  if (PART.includes('b')) {
    await one('fast-harmless', { net: 'fast', state: 'saved', text: OK }); await one('fast-harmless-twice', { net: 'fast', state: 'saved', text: OK, press: 'twice', wait: 0 }); await one('fast-english-skipped', { net: 'fast', state: 'skip', text: EN }); await one('fast-skip', { net: 'fast', state: 'skip', text: J }); await one('fast-saved-atonce', { net: 'fast', state: 'saved', text: J, wait: 0 });
    await one('slow2-harmless', { net: 'slow2', state: 'saved', text: OK, wait: 0 }); await one('slow2-twice', { net: 'slow2', state: 'skip', text: J, press: 'twice', wait: 0 }); await one('slow6-twice', { net: 'slow6', state: 'skip', text: J, press: 'twice', wait: 0 }); await one('drop-english', { net: 'drop', state: 'skip', text: EN }); await one('drop-atonce', { net: 'drop', state: 'skip', text: J, wait: 0 }); await one('e500-single', { net: 'e500', state: 'skip', text: J, press: 'single' }); await one('slow6-single', { net: 'slow6', state: 'skip', text: J, press: 'single', wait: 0 });
    await one('drop-child', { net: 'drop', state: 'saved', text: 'मीरा ने जस्टिन के साथ गाया', kid: 'Meera' }); await one('slow6-own', { net: 'slow6', state: 'skip', text: J, kid: 'Justin' });
  }
  if (PART.includes('v')) { for (const net of ['slow2', 'slow6', 'drop', 'e500'] as const) await one(`voice-${net}`, { net, state: net === 'e500' ? 'saved' : 'skip', text: J, voice: true }); await one('voice-fast', { net: 'fast', state: 'saved', text: OK, voice: true }); await one('voice-fast-skip', { net: 'fast', state: 'skip', text: 'मीरा ने जस्टिन के साथ गाया', kid: 'Meera', voice: true }); }
  k.clear(m); say('all rows', k.family(m));
});
