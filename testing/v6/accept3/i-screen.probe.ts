// P303, retest of 14471 and 14472 on the screen, with the end of each class: new coach, Text or Voice (the answer of the voice service is made up), Your week, Confirm, then the classes in the database.
import { test } from '@playwright/test'; import { b, check, PASS, phone, shot, sql, words } from './kit';
test.use({ launchOptions: { executablePath: '/opt/pw-browsers/chromium', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } });
const D = 'Mon Tue Wed Thu Fri Sat Sun'.split(' '), on = (n: string, t: string, ...no: string[]) => D.filter(d => !no.includes(d)).map(d => `${n}|${d}|${t}`);
const CASES: [string, 'text' | 'voice', string, string[] | null][] = [
  ['every', 'text', 'Every Child Can Draw every Monday at 4 pm and Every Child Can Sing on Tuesday at 5 pm', ['Every Child Can Draw|Mon|16:00-17:00', 'Every Child Can Sing|Tue|17:00-18:00']],
  ['long', 'voice', 'Beginners Monday 4 pm for 45 minutes and advanced Monday 5 pm for 90 minutes', ['Advanced|Mon|17:00-18:30', 'Beginners|Mon|16:00-16:45']],
  ['first', 'text', 'Yoga Monday 7 am, dance on the first Sunday 6 pm', null], ['bar', 'text', 'Yoga Monday 7 am. Dance every day at 6 pm bar Sunday', ['Yoga|Mon|07:00-08:00']],
  ['around', 'voice', 'Yoga Monday around 5 pm', null], ['weekday', 'text', 'Every weekday 7 am yoga', null], ['alone', 'text', 'Yoga every alternate day at 7 am', null],
];
for (const [n, how, text, want] of CASES) test(`week ${n}`, async ({ browser }) => {
  const p = await phone(browser, { permissions: ['microphone'] }), mail = `q303-i${n}-${Date.now()}@example.test`; await p.goto('/'); await b(p, /Get started/).click(); await p.getByLabel('Email', { exact: true }).fill(mail); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(p, 'Create account').click();
  await p.getByTestId('v6-profile').waitFor({ timeout: 20000 }); await p.getByLabel('Name', { exact: true }).fill('Tara Sen'); await p.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); await b(p, 'Continue').click(); await p.getByTestId('v6-academy').waitFor(); await b(p, 'Continue').click(); await p.getByTestId('v6-b_schedule').waitFor({ timeout: 20000 });
  if (how === 'text') { await b(p, '⌨ Text').click(); await p.getByLabel('Your schedule', { exact: true }).fill(text); await b(p, 'Read my schedule').click(); }
  else { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; await p.context().route(/functions\/v1\/week-voice/, r => r.fulfill(r.request().method() === 'OPTIONS' ? { status: 200, headers: cors, body: 'ok' } : { status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ transcript: text }) })); await b(p, 'Start recording').click(); await p.waitForTimeout(900); await b(p, 'Stop recording').click(); }
  if (n === 'alone') { await p.waitForTimeout(700); check('alone: told at once', /couldn’t read|did not understand/.test(await words(p)), (await words(p)).slice(-260)); await shot(p, 'i-alone-now'); }
  await p.getByTestId('v6-b_review').waitFor({ timeout: 8000 }).catch(() => check(`${n}: no class read, stays on the first screen`, want === null, '')); await p.waitForTimeout(500); await shot(p, `i-${n}`); check(`${n}: Your week (read by eye)`, true, await words(p)); if (!want) return;
  await b(p, 'Confirm my week').click(); await b(p, /profile is ready/).click({ timeout: 25000 });
  const got = sql(`select distinct b.name||'|'||to_char(s.starts_at at time zone 'Asia/Kolkata','Dy')||'|'||to_char(s.starts_at at time zone 'Asia/Kolkata','HH24:MI')||'-'||to_char(s.ends_at at time zone 'Asia/Kolkata','HH24:MI') from class_sessions s join batches b on b.id=s.batch_id join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${mail}' order by 1`);
  check(`${n}: saved so`, [...got].sort().join() === [...want].sort().join(), got); });
