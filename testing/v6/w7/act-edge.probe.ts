// Lane ACT: double taps on every save and send button, class actions on past, running, coming and empty days, unsaved work.
import { test } from '@playwright/test';
import { DIR, remember, state, walk } from './act';
import { b, onboard, sql, watch } from './real';
const who = process.env.ACT ?? 'edge2', email = `act-${who}@example.test`;
const one = (q: string) => { try { return sql(q.replace('$A', `(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}')`)).join(' ; '); } catch (e) { return 'SQL ' + String(e).slice(0, 200); } };
test('edge 1: week, students, second batch', async ({ page }) => {
  test.setTimeout(200_000); const log = watch(page); const say = async (n: string) => { const s = await state(page); await page.screenshot({ path: `${DIR}e-${n}.png` }); console.log(`## ${n} [${s.route}] ${s.words.slice(0, 420)}`); if (log.length) console.log('  E:', log.splice(0).slice(0, 3).join(' || ')); };
  await onboard(page, { email, name: 'Ananya Rao', gender: 'Female', week: null }); await page.getByTestId('v6-today').waitFor(); await say('later');
  await walk(page, ['Start here', '⌨']).catch(e => console.log(String(e).slice(0, 200))); await say('start-here');
  await page.getByLabel('Your schedule', { exact: true }).fill('Wed 4pm Beginners, Thu 5pm Advanced'); await b(page, 'Read my schedule').dblclick(); await page.getByTestId('v6-b_review').waitFor(); await b(page, 'Confirm my week').dblclick(); await b(page, /profile is ready/).dblclick({ timeout: 20000 }); await page.waitForTimeout(800); await say('confirmed');
  console.log('batches', one('select count(*), string_agg(name,$$,$$) from batches where academy_id=$A'), 'sessions', one('select count(*),count(distinct (batch_id,starts_at)) from class_sessions where academy_id=$A'));
  await walk(page, ['Skip to Today']).catch(() => undefined); await page.getByTestId('v6-today').waitFor(); await b(page, /^Add Students/).click(); await page.getByLabel('Student names').fill('Aarav\nMira\nMira'); await b(page, 'Add these students').dblclick(); await page.waitForTimeout(1500); await say('students');
  console.log('students', one('select count(*), string_agg(name,$$,$$) from students where academy_id=$A'));
  await walk(page, ['tab:Today', 'Add a Batch']); await say('batch2'); await walk(page, ['⌨', '@Your schedule:Fri 6pm Weekend', 'Read my schedule']); await say('batch2-review'); await b(page, 'Confirm my week').dblclick(); await b(page, /profile is ready/).click({ timeout: 20000 }); await page.waitForTimeout(700); await say('batch2-done');
  console.log('batches', one('select count(*), string_agg(name,$$,$$) from batches where academy_id=$A'), 'sessions', one('select count(*),count(distinct (batch_id,starts_at)) from class_sessions where academy_id=$A'));
  await walk(page, ['Skip to Today']); await remember(page, who);
});
test('edge 2: class actions on each kind of day', async ({ browser }) => {
  test.setTimeout(110_000); const { visit, home } = await import('./act'); const page = await visit(browser, who), log = watch(page);
  const say = async (n: string) => { const s = await state(page); await page.screenshot({ path: `${DIR}e-${n}.png` }); console.log(`## ${n} [${s.route}] ${s.words.replace(/.*?(THIS WEEK|This week)/, '$1').slice(0, 640)}`); if (log.length) console.log('  E:', log.splice(0).slice(0, 3).join(' || ')); };
  const go = async (n: string, steps: string[]) => { try { await walk(page, steps); } catch (e) { console.log('!!', n, String(e).split('\n')[0], String(e).match(/name: [^)]*/)?.[0]); } await say(n); };
  if (!process.env.KEEP) { const next = (name: string, start: string) => one(`update class_sessions set starts_at=${start}, ends_at=${start}+interval '60 min' where id=(select s.id from class_sessions s join batches x on x.id=s.batch_id where s.academy_id=$A and x.name='${name}' and s.starts_at>now() order by s.starts_at limit 1)`);
    next('Beginners', "date_trunc('minute',now())-interval '10 min'"); next('Weekend', "date_trunc('minute',now())-interval '100 min'");
    one(`insert into enrolments(academy_id,student_id,batch_id,starts_on) select s.academy_id,s.id,x.id,current_date-7 from students s join batches x on x.academy_id=s.academy_id where s.academy_id=$A and x.name in ('Beginners','Advanced')`); }
  console.log('enrolled', one('select count(*) from enrolments where academy_id=$A'));
  await home(page); await go('today-live', ['#500']);
  await go('wed', ['tab:Classes']);
  await go('wed-running', ['=' + (await b(page, /Beginners/).first().getAttribute('aria-label'))]);
  await go('wed-again', ['=' + (await b(page, /Beginners/).first().getAttribute('aria-label'))]);
  await go('wed-past', ['=' + (await b(page, /Weekend/).first().getAttribute('aria-label'))]);
  await go('thu-cleared', ['Thu']); await go('back-to-wed', ['Wed']); await go('mon-past-empty', ['Mon']); await go('sat-empty', ['Sat']);
  await go('sat-add', ['+ Add a class']); await go('sat-added', ['@Class name:Saturday art', '@Time:10:00 AM', '2:+ Add this class', '#1500']);
  console.log('batches', one('select count(*), string_agg(name,$$,$$) from batches where academy_id=$A'), 'sat sessions', one("select count(*),count(distinct starts_at) from class_sessions s join batches x on x.id=s.batch_id where s.academy_id=$A and x.name='Saturday art'"));
  await go('sat-picked', ['=' + (await b(page, /Saturday art/).first().getAttribute('aria-label').catch(() => ''))]);
});
const opened = async (browser: import('@playwright/test').Browser) => { const { visit, home } = await import('./act'); const page = await visit(browser, who), log = watch(page);
  const say = async (n: string, from = '') => { const s = await state(page); await page.screenshot({ path: `${DIR}e-${n}.png` }); const i = from ? Math.max(0, s.words.indexOf(from)) : 0; console.log(`## ${n} [${s.route}] ${s.words.slice(i, i + 460)}`); if (log.length) console.log('  E:', log.splice(0).slice(0, 3).join(' || ')); };
  const go = async (n: string, steps: string[], from = '') => { try { await walk(page, steps); } catch (e) { console.log('!!', n, String(e).split('\n')[0], String(e).match(/name: [^)]*/)?.[0]); } await say(n, from); };
  const pick = async (name: RegExp) => { await b(page, name).first().click(); await page.waitForTimeout(400); }; await home(page); return { page, go, say, pick }; };
test('edge 3: message, cancel, put back, move; two quick taps each', async ({ browser }) => {
  test.setTimeout(110_000); const { page, go, pick } = await opened(browser), notes = () => one('select count(*), string_agg(body, $$ / $$ order by created_at) from batch_announcements where academy_id=$A');
  await go('thu', ['tab:Classes', 'Thu'], 'Sun'); await pick(/^5 – 6 PM/); await go('msg', ['Send broadcast message', '@Your message:Please bring a sketchbook tomorrow.', 'sh:e-msg-sheet', '2:Approve and send', '#1200'], 'Sun'); console.log('announcements', notes());
  await go('msg-name', ['Send broadcast message', '@Your message:Aarav did well today.'], 'Send broadcast message | Goes'); await go('msg-close', ['Not now'], 'Sun');
  await go('cancel', ['Cancel the class', '@Reason (parents will read it):Coach is unwell', 'sh:e-cancel-sheet'], 'Only'); await go('cancelled', ['2:Cancel and tell parents', '#1500'], 'Sun'); console.log('announcements', notes(), '|', one("select status,count(*) from class_sessions s join batches x on x.id=s.batch_id where s.academy_id=$A and x.name='Advanced' group by 1"));
  await pick(/^5 – 6 PM/).catch(() => undefined); await go('cancelled-actions', [], 'CHANGE'); await go('putback', ['Put it back', 'sh:e-putback-sheet', '2:Put it back', '#1500'], 'Sun'); console.log('announcements', notes());
  await pick(/^5 – 6 PM/).catch(() => undefined); await go('move', ['Reschedule', 'sh:e-move-sheet'], 'Only'); await go('moved', ['Fri 25', '@New time:6:00 PM', '2:Move', '#1500'], 'Sun'); console.log('announcements', notes(), '|', one("select min(starts_at at time zone 'Asia/Kolkata') from class_sessions s join batches x on x.id=s.batch_id where s.academy_id=$A and x.name='Advanced'"));
  await go('fri', ['Fri'], 'Sun'); void page;
});
test('edge 4: start, attendance, end, feedback; two quick taps each', async ({ browser }) => {
  test.setTimeout(110_000); const { page, go } = await opened(browser);
  await go('attendance', ['~Mark attendance', '#500']); for (const x of await b(page, 'Present').all()) await x.click(); await go('attendance-done', ['2:Done', '#1500']); console.log('attendance', one('select count(*),string_agg(status::text,$$,$$) from attendance where academy_id=$A'), 'history', one('select count(*) from attendance_history where academy_id=$A'));
  await go('ended', ['tab:Today', '2:End class', '#1500']); console.log('runs', one('select count(*),max(ended_at) from class_runs where academy_id=$A'));
  await go('fb', ['Next, 2 minutes', 'Focus', 'Great|Effort']).catch(() => undefined); await go('fb-preview', ['Preview message']); await go('fb-edit', ['Edit']); await go('fb-sent', ['Preview message', '2:Approve and send', '#2000']);
  console.log('observations', one('select count(*),count(distinct note),string_agg(status::text,$$,$$) from observations where academy_id=$A')); await go('sent-parent', ['See what the parent sees']); await go('sent-parent-back', ['Back']); await go('sent-finish', ['Back to Today']);
});
test('edge 5: unsaved work', async ({ browser }) => {
  test.setTimeout(115_000); const { page, go } = await opened(browser);
  await go('u-add', ['Add Students', '@Student names:Unsaved One', '=Back']); await go('u-add-keep', ['Keep']); console.log('field', await page.getByLabel('Student names').inputValue().catch(() => 'gone')); await go('u-add-tab', ['tab:Classes']); await go('u-add-leave', ['Leave']);
  await go('u-prep', ['tab:Today', 'Next class, open plan', 'Make it your own', '@Your plan:My own words', 'tab:Students']); await go('u-prep-leave', ['Leave']);
  await go('u-sched-text', ['tab:Today', 'Add a Batch', '⌨', '@Your schedule:Sun 9am Sunday club', '=Back']); await go('u-sched-text-again', ['Add a Batch', '⌨']); console.log('schedule text after Back:', JSON.stringify(await page.getByLabel('Your schedule').inputValue().catch(() => 'gone')));
  await go('u-fb', ['=Back', 'tab:Feedback', 'Type', '@Write feedback:A few careful words', 'tab:Today', 'tab:Feedback']); console.log('feedback after another tab:', JSON.stringify(await page.getByLabel('Write feedback').inputValue().catch(() => 'gone')));
  await page.reload(); await page.getByTestId('v6-today').waitFor(); await go('u-fb-reload', ['tab:Feedback']); console.log('feedback after a reload:', JSON.stringify(await page.getByLabel('Write feedback').inputValue().catch(() => 'gone')));
  await go('u-att', ['tab:Classes', 'Open Beginners', 'Attendance', 'Absent', '=Back'], 'ATTENDANCE'); await go('u-msg', ['tab:Classes', 'Thu']);
});
test('edge 6: plan, idea, invite, fee, publish, course; two quick taps each', async ({ browser }) => {
  test.setTimeout(115_000); const { go } = await opened(browser);
  await go('d-plan', ['Next class, open plan', 'Make it your own', '@Your plan:My own words for this class', '2:Save my plan', '#800']); console.log('plans', one('select count(*),count(distinct session_id),max(version) from session_plans p join batches x on x.id=p.batch_id where x.academy_id=$A'));
  await go('d-idea', ['tab:Today', 'Try this today', '2:Add to my next class', '#1200']); console.log('plans', one("select count(*),max(version),string_agg((select string_agg(s->>'title',$$|$$) from jsonb_array_elements(p.plan->'stages') s),$$ // $$),string_agg(plan->>'own',$$,$$) from session_plans p join batches x on x.id=p.batch_id where x.academy_id=$A"));
  await go('d-course', ['tab:Today', 'Creativity awaits', 'Use this course', '2:Approve and use it', '#1200'], 'MAKE IT'); console.log('paths', one('select count(*),count(distinct batch_id),max(version) from batch_teaching_paths where academy_id=$A'));
  await go('d-invite', ['tab:Today', '=Menu', '🏫', '2:Invite a coach', '#1200']); console.log('invites', one('select count(*) from academy_invites where academy_id=$A'));
  await go('d-publish', ['tab:Today', 'View Your Profile', '2:Publish', '#1200'], 'YOUR PAGE'); await go('d-add', ['Add these details', '#800']); await go('d-old-back', ['Go back', '#600'], 'YOUR PAGE');
});
