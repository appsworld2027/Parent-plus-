// Lane RUB: 13736, neighbours. EXPECTED: when the first save fails, or the course file comes last (6 s late), the lesson shown is still saved, at the latest when the class is opened again; the coach's own words stay.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { signIn, sql } from './real';
import { home, openClass } from './rty-kit';
import { academyOf, phone } from './rua-kit';
import { EV } from './rub-kit';
const say = (s: string) => { console.log(s); appendFileSync(`${EV}Q280K2-13736--log.txt`, s + '\n'); };
test('late and failed', async ({ browser }) => { test.setTimeout(200_000); const e = sql("select email from auth.users where email like 'rub-beg%' order by created_at desc limit 1")[0], ac = academyOf(e), id = sql(`select s.id from session_plans sp join class_sessions s on s.id=sp.session_id where s.academy_id='${ac}' order by s.starts_at limit 1`)[0], p = await phone(browser);
  const reset = (own: string) => sql(`set session_replication_role=replica; update session_plans set plan=jsonb_set(jsonb_set(jsonb_set(plan,'{templateId}','"cr-scissor-skills"'),'{title}','"Scissor skills"'),'{own}','"${own}"'), updated_at=now()-interval '40 min', created_at=now()-interval '40 min' where session_id='${id}'; update batch_teaching_paths set created_at=now()-interval '20 min' where academy_id='${ac}'; update class_sessions set starts_at=now()-interval '3 min', ends_at=now()+interval '50 min' where id='${id}'`), now = () => sql(`select plan->>'title', plan->>'own' from session_plans where session_id='${id}'`)[0].replace(/\t/g, ' ; ');
  await signIn(p, e); await p.getByTestId('v6-today').waitFor(); let fail = 1; await p.route(/rest\/v1\/session_plans/, r => r.request().method() === 'PATCH' && fail-- > 0 ? r.abort() : r.fallback());
  for (const how of [1, 2]) { reset('words f' + how); fail = 1; await openClass(p); await p.waitForTimeout(2500); say(`first save cut off, run ${how}: database ${now()}`); await openClass(p); await p.waitForTimeout(2500); say(`opened again: ${now()}`); }
  fail = 0; for (const s of [1, 2]) { reset('words l' + s); let late = 0; await p.route(/_expo\/static\/js.*\.js/, async r => { if (late === 0 && /entry|index/.test(r.request().url())) return r.fallback(); late++; await new Promise(x => setTimeout(x, 6000)); return r.fallback(); }); await p.route(/_expo\/static\/js(?!.*(entry|index)).*\.js/, async r => { late++; await new Promise(x => setTimeout(x, 6000)); return r.fallback(); }); await home(p); await p.waitForTimeout(11000); say(`parts of the app 6 s late (${late} files), run ${s}: ${now()}`); await p.unrouteAll({ behavior: 'ignoreErrors' }); }
  await p.screenshot({ path: `${EV}Q280K2-13736--screen.png` }); });
