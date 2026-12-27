// P326, C-30 followed up: three classes of three days are saved whole, or, when a request is lost, Try again completes them without a double. LOSE=0 none lost; else the numbers of the class_sessions requests that are answered 502.
import { test } from '@playwright/test';
import { b, make, phone, signIn, sql, words } from '../accept3/kit';
import { byHand } from '../week-support';
import { say, OUT } from './kit';
void byHand;
for (const [n, lose] of [['a', []], ['b', []], ['lost', [2]]] as [string, number[]][]) test(`save ${n}`, async ({ browser }) => { test.setTimeout(100_000);
  const s = make<Record<string, { email: string; ac: string }>>(`sv${n}`, `o=coach('sv${n}','Ananya Rao',('drawing',),'F'); out(OUT,o=o)`), p = await phone(browser, {}); const bad: string[] = [], seen: Record<string, number> = {}; let writes = 0;
  p.on('response', r => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); }); p.on('requestfailed', r => bad.push(`failed ${r.failure()?.errorText} ${new URL(r.url()).pathname}`));
  await signIn(p, s.o.email); await p.getByTestId('v6-b_schedule').waitFor({ timeout: 25000 }); await b(p, 'Dismiss notification').click({ timeout: 2500 }).catch(() => undefined); await b(p, '✋ Manual').click();
  for (const [i, c] of ['Beginners', 'Intermediate', 'Advanced'].entries()) await byHand(p, ['Mon', 'Wed', 'Fri'], `${4 + i}pm`, c);
  await b(p, 'Preview my week').click(); await p.getByTestId('v6-b_review').waitFor(); bad.length = 0; p.on('request', r => { if (r.method() === 'POST') { const k = new URL(r.url()).pathname.split('/').pop()!; seen[k] = (seen[k] ?? 0) + 1; } });
  if (lose.length) await p.route(/rpc\/|class_sessions/, async (r, q) => { if (q.method() === 'POST' && /session|schedule|weekly/i.test(q.url()) && lose.includes(++writes)) return r.fulfill({ status: 502, body: '' }); return r.continue(); });
  const count = () => sql(`select b.name,extract(isodow from s.starts_at at time zone 'Asia/Kolkata'),count(*),count(distinct s.starts_at) from class_sessions s join batches b on b.id=s.batch_id where s.academy_id='${s.o.ac}' group by 1,2 order by 1,2`).map(x => x.replace(/\t/g, ' '));
  const t = Date.now(); await b(p, 'Confirm my week').click(); const end = async () => { for (let i = 0; i < 100; i++) { if (await b(p, 'Try again').count()) return 'NOT SAVED'; if (await b(p, /Your profile is ready/).count()) return 'saved'; await p.waitForTimeout(250); } return 'neither in 25 s'; };
  let how = await end(); say(`save ${n}`, [how, `${Date.now() - t} ms`, 'bad answers', bad.splice(0), 'POST requests', seen, count()]); if (how === 'NOT SAVED') { await p.screenshot({ path: `${OUT}/shots/save-${n}.png` }); await b(p, 'Try again').click(); await p.waitForTimeout(800); how = await end(); say(`save ${n} after Try again`, [how, bad, count(), (await words(p)).slice(0, 200)]); } });
