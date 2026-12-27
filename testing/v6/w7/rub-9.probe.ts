// Lane RUB: 13736, course files late, watched for 45 s. EXPECTED: when the first save fails, or the course file comes last (6 s late), the lesson shown is still saved, at the latest when the class is opened again; the coach's own words stay.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { signIn, sql } from './real';
import { home, openClass } from './rty-kit';
import { academyOf, phone } from './rua-kit';
import { EV } from './rub-kit';
const say = (s: string) => { console.log(s); appendFileSync(`${EV}Q280K2-13736--log.txt`, s + '\n'); };
test('late files', async ({ browser }) => { test.setTimeout(200_000); const e = sql("select email from auth.users where email like 'rub-beg%' order by created_at desc limit 1")[0], ac = academyOf(e), id = sql(`select s.id from session_plans sp join class_sessions s on s.id=sp.session_id where s.academy_id='${ac}' order by s.starts_at limit 1`)[0], p = await phone(browser);
  const reset = (own: string) => sql(`set session_replication_role=replica; update session_plans set plan=jsonb_set(jsonb_set(jsonb_set(plan,'{templateId}','"cr-scissor-skills"'),'{title}','"Scissor skills"'),'{own}','"${own}"'), updated_at=now()-interval '40 min', created_at=now()-interval '40 min' where session_id='${id}'; update batch_teaching_paths set created_at=now()-interval '20 min' where academy_id='${ac}'; update class_sessions set starts_at=now()-interval '3 min', ends_at=now()+interval '50 min' where id='${id}'`), now = () => sql(`select plan->>'title', plan->>'own' from session_plans where session_id='${id}'`)[0].replace(/\t/g, ' ; ');
  await signIn(p, e); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(2000); const log: string[] = []; let t0 = 0; p.on('request', r => { if (/session_plans/.test(r.url()) && r.method() === 'PATCH') log.push(`PATCH +${Date.now() - t0} ms`); });
  for (const s of [1, 2]) for (const ms of [0, 3000, 6000]) { reset(`words ${s} ${ms}`); await p.route(/_expo\/static\/js.*\.js/, async r => { const u = r.request().url().split('/').pop()!.slice(0, 22); if (!/entry|^index/.test(u)) { log.push(`${u} asked +${Date.now() - t0}`); await new Promise(x => setTimeout(x, ms)); } return r.fallback(); });
    log.length = 0; t0 = Date.now(); await home(p); let saved = -1; while (Date.now() - t0 < 45_000) { if (!now().startsWith('Scissor')) { saved = Date.now() - t0; break; } await p.waitForTimeout(500); } const shown = (await p.locator('body').innerText()).includes('Tear and paste'); say(`Today, app files ${ms} ms late, run ${s}: saved ${saved < 0 ? 'NOT in 45 s' : `after ${saved} ms`}; the screen shows the new lesson ${shown}; ${now()}; ${log.join(', ')}`); await p.unrouteAll({ behavior: 'ignoreErrors' }); }
});
