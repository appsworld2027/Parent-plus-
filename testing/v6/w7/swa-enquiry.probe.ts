// Lane SWA, QA-DEF-13781: Reply and Invite to connect never name a child of the academy. Expected, written first: a typed or saved name is refused and nothing is copied; a word like a name, and a name that stands only in the parent's note, is asked about on the press;
// the parent's own names and harmless words are copied word for word; when the list of children cannot be read nothing goes and Try again repairs it. Local only.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql } from './real';
const D = '/tmp/w7/swa/', m = JSON.parse(readFileSync(D + 'main.json', 'utf8')), only = process.env.ONLY?.split(',');
const say = (...x: unknown[]) => console.log('>>', x.map(v => (typeof v === 'string' ? v : JSON.stringify(v))).join(' '));
const CASES: [string, string, 'Reply' | 'Invite', string, string?][] = [
  ['plain', 'Priya', 'Reply', 'Hello Priya, thank you. We meet on Saturday at 5.'], ['typed', 'Priya', 'Reply', 'Hello Priya, Justin and Kabir love this class.'], ['spelled', 'Priya', 'Reply', 'बल्लू ने आज अच्छा गाया, आप भी आइए'],
  ['open-hi', 'Priya', 'Reply', 'जस्टिन को यह क्लास पसंद है'], ['like-no', 'Priya', 'Reply', 'Mira will show you the hall.', 'No'], ['like-yes', 'Priya', 'Reply', 'Mira will show you the hall.', 'Yes'], ['left', 'Priya', 'Reply', 'Zubin liked it very much.'],
  ['own', 'Anita', 'Reply', 'Hello Anita, Justin can come on Saturday.'], ['own-other', 'Anita', 'Reply', 'Hello Anita, Justin can come with Kabir.'], ['note', 'Sunita', 'Reply', 'Hello Sunita, Kabir comes on Saturday too.', 'No'],
  ['inv-plain', 'Priya', 'Invite', 'Hello Priya, please open http://127.0.0.1/parent to connect.'], ['inv-typed', 'Priya', 'Invite', 'Hello Priya, sit with Kabir.'], ['inv-spelled', 'Priya', 'Invite', 'बल्लू भी आता है'],
];
const NET = process.env.NET ?? ''; // list = the children cannot be read; late / fail = the spellings
test('enquiry', async ({ browser }) => {
  test.setTimeout(400_000); const p = await (await browser.newContext({ viewport: { width: 390, height: 812 }, permissions: ['clipboard-read', 'clipboard-write'] })).newPage(); p.setDefaultTimeout(8000);
  await signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); let broken = !!NET;
  if (NET === 'late' || NET === 'fail') await p.route(/rpc\/v6_child_spellings/, async r => { if (!broken) return r.continue(); if (NET === 'fail') return r.abort(); await new Promise(x => setTimeout(x, 6000)); await r.continue(); });
  if (NET === 'list') await p.route(/rest\/v1\/(students|enrolments)\b/, r => (broken ? r.abort() : r.continue()));
  for (const [n, who, kind, text, answer] of CASES) {
    if (only && !only.includes(n)) continue;
    sql(`begin; update visitor_requests set status='new' where coach_user_id=(select id from auth.users where email='${m.owner}'); commit`);
    try {
      await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await b(p, 'Notifications').click(); await p.waitForTimeout(1200); await p.getByText(/enquir/i).first().click(); await b(p, `Reply to ${who}`).or(p.getByLabel(`Reply to ${who}`)).first().waitFor();
      await p.evaluate(() => navigator.clipboard.writeText('(empty)')); if (NET !== 'late') await p.waitForTimeout(1200);
      await p.getByLabel(kind === 'Reply' ? `Reply to ${who}` : new RegExp(`^Invite ${who}`)).first().click(); const s = p.getByTestId('v6-sheet'); await s.locator('textarea').last().fill(text); await p.waitForTimeout(700);
      const words = async () => (await s.count()) ? (await s.innerText()).replace(/\s*\n\s*/g, ' | ').slice(-420) : 'closed', go = s.getByRole('button', { name: /^Approve/ }), on = async () => (await go.count()) ? !(await go.isDisabled()) : null, copied = () => p.evaluate(() => navigator.clipboard.readText());
      say(`== ${n} [${kind} ${who}]`, text, '| button on:', await on(), '| before press:', (await words()).replace(/^.*Your message/, '')); await p.screenshot({ path: `${D}shots/${NET}${n}-0.png` }); if (await on()) { await go.click(); await p.waitForTimeout(NET === 'late' ? 4500 : 900); }
      say('  after press:', await words(), '| copied:', await copied()); await p.screenshot({ path: `${D}shots/${NET}${n}.png` });
      if (answer && await s.count()) { await s.getByRole('button', { name: new RegExp('^' + answer) }).first().click(); await p.waitForTimeout(500); say('  answered', answer, '| on:', await on(), '| copied:', await copied()); if (await on()) { await go.click(); await p.waitForTimeout(900); } say('  end:', await words(), '| copied:', await copied()); await p.screenshot({ path: `${D}shots/${NET}${n}-2.png` }); }
      if (NET === 'list') { broken = false; await b(p, /^Try again/).last().click(); await p.waitForTimeout(2500); say('  after Try again:', await words(), '| on:', await on()); if (await on()) { await go.click(); await p.waitForTimeout(900); } say('  copied:', await copied()); broken = true; }
    } catch (e) { say('!!', n, String(e).split('\n')[0].slice(0, 200), (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').slice(-400)); await p.screenshot({ path: `${D}shots/err-${n}.png` }); }
  }
  say('rows', sql(`select parent_first_name||' '||status from visitor_requests where coach_user_id=(select id from auth.users where email='${m.owner}') order by 1`));
});
