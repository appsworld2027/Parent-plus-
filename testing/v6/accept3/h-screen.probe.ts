// P303, second retest on the screen: 14464 rest, 14468 to 14470, the question about an unknown word: new coach, Text or Voice (the answer of the voice service is made up), Your week, Confirm, then the classes in the database.
import { test } from '@playwright/test'; import { b, check, PASS, phone, shot, sql, words } from './kit';
test.use({ launchOptions: { executablePath: '/opt/pw-browsers/chromium', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } });
const D = 'Mon Tue Wed Thu Fri Sat Sun'.split(' '), on = (n: string, t: string, ...no: string[]) => D.filter(d => !no.includes(d)).map(d => `${n}|${d}|${t}`);
const CASES: [string, 'text' | 'voice', string, string[] | null][] = [
  ['leaving', 'text', 'Karate every day leaving Tuesday at quarter to 6 pm', on('Karate', '17:45', 'Tue')],
  ['half', 'voice', 'Beginners Monday half past 4 pm and advanced Tuesday quarter past 6 pm', ['Advanced|Tue|18:15', 'Beginners|Mon|16:30']],
  ['hindi', 'voice', 'कक्षा 5 सोमवार शाम साढ़े चार बजे। गुरुवार शाम पौने सात बजे कथक।', ['कक्षा 5|Mon|16:30', 'कथक|Thu|18:45']],
  ['asked', 'text', 'Yoga every alternate day at 7 am, Chess Tuesday 5 pm', ['Chess|Tue|17:00']], ['every', 'text', 'Every Child Can Draw Monday 4 pm, Dance on the first Sunday 6 pm', null], ['noon', 'text', 'Chess Sunday quarter to 12 noon', null],
];
for (const [n, how, text, want] of CASES) test(`week ${n}`, async ({ browser }) => {
  const p = await phone(browser, { permissions: ['microphone'] }), mail = `q303-h${n}-${Date.now()}@example.test`; await p.goto('/'); await b(p, /Get started/).click(); await p.getByLabel('Email', { exact: true }).fill(mail); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(p, 'Create account').click();
  await p.getByTestId('v6-profile').waitFor({ timeout: 20000 }); await p.getByLabel('Name', { exact: true }).fill('Tara Sen'); await p.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); await b(p, 'Continue').click(); await p.getByTestId('v6-academy').waitFor(); await b(p, 'Continue').click(); await p.getByTestId('v6-b_schedule').waitFor({ timeout: 20000 });
  if (how === 'text') { await b(p, '⌨ Text').click(); await p.getByLabel('Your schedule', { exact: true }).fill(text); await b(p, 'Read my schedule').click(); }
  else { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; await p.context().route(/functions\/v1\/week-voice/, r => r.fulfill(r.request().method() === 'OPTIONS' ? { status: 200, headers: cors, body: 'ok' } : { status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ transcript: text }) })); await b(p, 'Start recording').click(); await p.waitForTimeout(900); await b(p, 'Stop recording').click(); }
  await p.getByTestId('v6-b_review').waitFor({ timeout: 8000 }).catch(() => check(`${n}: no class read, stays on the first screen`, want === null, '')); await p.waitForTimeout(500); await shot(p, `h-${n}`); check(`${n}: Your week (read by eye)`, true, await words(p)); if (!want) return;
  await b(p, 'Confirm my week').click(); await b(p, /profile is ready/).click({ timeout: 25000 });
  const got = sql(`select distinct b.name||'|'||to_char(s.starts_at at time zone 'Asia/Kolkata','Dy')||'|'||to_char(s.starts_at at time zone 'Asia/Kolkata','HH24:MI') from class_sessions s join batches b on b.id=s.batch_id join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${mail}' order by 1`);
  check(`${n}: saved so`, [...got].sort().join() === [...want].sort().join(), got); });
