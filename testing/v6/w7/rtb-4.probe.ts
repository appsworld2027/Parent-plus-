// Lane RTB: the coach's words go to the owner once; sent once, or given back once; two owner phones at the same moment; the parent reads only what was sent.
import { test, type Page } from '@playwright/test';
import { b, classNow, PASS, signIn, sql } from './real';
import { academyOf, phone, st, steps, tab } from './rtb';
const v = st(), ac = academyOf(v.owner);
const db = () => sql(`select left(o.note,40),o.status,coalesce(f.state,'-'),(select count(*) from parent_feedback_handoffs h where h.observation_id=o.id) from observations o left join feedback_for_owner f on f.observation_id=o.id where o.academy_id='${ac}' order by o.created_at`).map(x => x.replace(/\t/g, '|')).join(' ; ');
test('saved words', async ({ browser }) => {
  test.setTimeout(240_000); console.log('class', classNow(v.owner, 10)); const [c, w, w2, px] = await Promise.all([0, 1, 2, 3].map(() => phone(browser))), C = steps(c, 'fbc'), W = steps(w, 'fbo'), X = steps(w2, 'fbx');
  await signIn(c, v.nehaMail); await c.getByTestId('v6-today').waitFor(); for (const q of [w, w2]) { await signIn(q, v.owner); await q.getByTestId('v6-today').waitFor(); }
  await px.goto('/parent'); await px.getByLabel('Email address').first().fill(v.parent); await px.locator('input[type=password]').first().fill(PASS); await b(px, 'Sign in').click(); await b(px, 'Refresh family records').waitFor();
  const sees = async (word: string) => { await b(px, 'Refresh family records').click(); await px.waitForTimeout(1800); const t = await px.locator('body').innerText(); return `${word}: parent sees ${t.split(word).length - 1}`; };
  const write = async (text: string) => { await c.goto('/'); await c.getByTestId('v6-today').waitFor(); await tab(c, 'Feedback'); await c.waitForTimeout(900); await b(c, /Type$/).click(); await b(c, 'Mira S').click(); await c.getByLabel('Write feedback').fill(text); await b(c, 'Preview message').click(); await c.waitForTimeout(900); };
  const open = async (q: Page) => { await q.goto('/'); await q.getByTestId('v6-today').waitFor(); await q.waitForTimeout(1500); await b(q, /^Notifications/).first().click(); await b(q, /to approve/).click(); await q.waitForTimeout(900); };
  await C('preview', () => write('mixed nine greens in class today')); await C('saved', () => b(c, 'Approve and save for the owner').dblclick(), 1500); console.log('DB', db(), '//', await sees('nine greens'));
  await W('review', () => open(w)); await W('sent', () => b(w, 'Approve and send').dblclick(), 1800); console.log('DB', db(), '//', await sees('nine greens'));
  // two owner phones: given back on one, sent on the other
  await write('talked over others twice'); await b(c, 'Approve and save for the owner').click(); await c.waitForTimeout(1500); await open(w); await open(w2);
  await W('gaveback', () => b(w, /Give it back/).click(), 1500); await X('late-send', () => b(w2, 'Approve and send').click(), 1500); console.log('DB', db(), '//', await sees('talked over'));
  await X('late-send2', () => b(w2, /Approve and send|Try again/).first().click(), 1500); console.log('DB', db(), '//', await sees('talked over'));
  await C('told', async () => { await c.goto('/'); await c.getByTestId('v6-today').waitFor(); await c.waitForTimeout(1800); await b(c, /^Notifications/).first().click(); }, 1200); await C('returned', () => b(c, /not sent/).click());
  // the other way: sent on one, given back on the other
  await write('drew one long line'); await b(c, 'Approve and save for the owner').click(); await c.waitForTimeout(1500); await open(w); await open(w2);
  await W('sent-first', () => b(w, 'Approve and send').click(), 1500); await X('late-back', () => b(w2, /Give it back/).click(), 1500); console.log('DB', db(), '//', await sees('one long line'));
  // both at the same instant
  await write('painted a slow sky'); await b(c, 'Approve and save for the owner').click(); await c.waitForTimeout(1500); await open(w); await open(w2);
  await Promise.all([b(w, 'Approve and send').click(), b(w2, 'Approve and send').click()]); await W('both-a', undefined, 1500); await X('both-b', undefined, 100); console.log('DB', db(), '//', await sees('slow sky'));
  await write('folded a paper bird'); await b(c, 'Approve and save for the owner').click(); await c.waitForTimeout(1500); await open(w); await open(w2);
  await Promise.all([b(w, 'Approve and send').click(), b(w2, /Give it back/).click()]); await W('race-a', undefined, 1500); await X('race-b', undefined, 100); console.log('DB', db(), '//', await sees('paper bird'));
  await C('final', async () => { await c.goto('/'); await c.getByTestId('v6-today').waitFor(); await c.waitForTimeout(1800); await b(c, /^Notifications/).first().click(); }, 1200);
});
