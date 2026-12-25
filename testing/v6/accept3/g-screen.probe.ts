// P303, retest of 14464, 14465 and the Hindi week on the screen: new coach, Text or Voice (the answer of the voice service is made up), Your week, Confirm, then the classes in the database.
import { test } from '@playwright/test'; import { b, check, PASS, phone, shot, sql, words } from './kit';
test.use({ launchOptions: { executablePath: '/opt/pw-browsers/chromium', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] } });
const D = 'Mon Tue Wed Thu Fri Sat Sun'.split(' '), on = (n: string, t: string, ...no: string[]) => D.filter(d => !no.includes(d)).map(d => `${n}|${d}|${t}`);
const CASES: [string, 'text' | 'voice', string, string[] | null][] = [
  ['except', 'text', 'Dance every day at 6 pm except Sunday', on('Dance', '18:00', 'Sun')], ['two', 'text', 'Dance every day at 6 pm except Sunday and yoga on Sunday at 8 am', [...on('Dance', '18:00', 'Sun'), 'Yoga|Sun|08:00']],
  ['class5', 'text', 'Class 5 Monday 4 pm and Class 5 A Tuesday 5 pm', ['Class 5|Mon|16:00', 'Class 5 A|Tue|17:00']],
  ['hindi', 'voice', 'सोमवार से शनिवार शाम 6 बजे कथक लेकिन बुधवार को नहीं, और रविवार सुबह 9 बजे चित्रकला', [...on('कथक', '18:00', 'Wed', 'Sun'), 'चित्रकला|Sun|09:00']],
  ['half', 'voice', 'मंगलवार शाम 5 बजे योग। शुक्रवार शाम साढ़े पाँच बजे संगीत।', ['योग|Tue|17:00']], ['leaving', 'text', 'Dance every day at 6 pm leaving Sunday', null],
];
for (const [n, how, text, want] of CASES) test(`week ${n}`, async ({ browser }) => {
  const p = await phone(browser, { permissions: ['microphone'] }), mail = `q303-g${n}-${Date.now()}@example.test`; await p.goto('/'); await b(p, /Get started/).click(); await p.getByLabel('Email', { exact: true }).fill(mail); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(p, 'Create account').click();
  await p.getByTestId('v6-profile').waitFor({ timeout: 20000 }); await p.getByLabel('Name', { exact: true }).fill('Tara Sen'); await p.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); await b(p, 'Continue').click(); await p.getByTestId('v6-academy').waitFor(); await b(p, 'Continue').click(); await p.getByTestId('v6-b_schedule').waitFor({ timeout: 20000 });
  if (how === 'text') { await b(p, '⌨ Text').click(); await p.getByLabel('Your schedule', { exact: true }).fill(text); await b(p, 'Read my schedule').click(); }
  else { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; await p.context().route(/functions\/v1\/week-voice/, r => r.fulfill(r.request().method() === 'OPTIONS' ? { status: 200, headers: cors, body: 'ok' } : { status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ transcript: text }) })); await b(p, 'Start recording').click(); await p.waitForTimeout(900); await b(p, 'Stop recording').click(); }
  await p.getByTestId('v6-b_review').waitFor({ timeout: 8000 }); await p.waitForTimeout(500); await shot(p, `g-${n}`); check(`${n}: Your week (read by eye)`, true, await words(p)); if (!want) return;
  await b(p, 'Confirm my week').click(); await b(p, /profile is ready/).click({ timeout: 25000 });
  const got = sql(`select distinct b.name||'|'||to_char(s.starts_at at time zone 'Asia/Kolkata','Dy')||'|'||to_char(s.starts_at at time zone 'Asia/Kolkata','HH24:MI') from class_sessions s join batches b on b.id=s.batch_id join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${mail}' order by 1`);
  check(`${n}: saved so`, [...got].sort().join() === [...want].sort().join(), got); });
