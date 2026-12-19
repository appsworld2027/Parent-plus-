import { BASE, state, save, launch, page, shot, note, flush } from './lib.mjs';
const b = await launch(); const C = await page(b);
const by = n => C.getByRole('button', { name: n, exact: true }), lbl = n => C.getByLabel(n, { exact: true });
await C.goto(BASE + '/', { waitUntil: 'networkidle' }); await lbl('Email address').fill(state.coachEmail); await lbl('Password').fill(state.pw); await by('Sign in').click();
await C.getByRole('tab', { name: 'Students', exact: true }).waitFor({ timeout: 30000 });
// class today (for parent quick signals)
try {
  const fmt = (d) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }; };
  const s = fmt(new Date(Date.now() + 60 * 60000)), e = fmt(new Date(Date.now() + 105 * 60000));
  await C.getByRole('tab', { name: 'Schedule', exact: true }).click();
  await by('Add a class').click(); await lbl('Class batch').selectOption({ label: state.batch });
  await lbl('Start date (YYYY-MM-DD)').fill(s.date); await lbl('Start time (HH:MM, 24 hour)').fill(s.time); await lbl('End time (HH:MM, 24 hour)').fill(e.time);
  await by('Save class').click(); await C.waitForTimeout(5000); await shot(C, 'Q16-SETUP', '04-coach-class-today');
  state.classToday = s; save(); note('class', 'class today ' + JSON.stringify(s));
} catch (e) { note('class', 'ERR ' + String(e).split('\n')[0]); await shot(C, 'Q16-SETUP', '04-coach-class-error'); }
// Post feedback
try {
  await C.getByRole('tab', { name: 'Post', exact: true }).click().catch(async () => { await C.getByRole('button', { name: /Post/ }).first().click(); });
  await C.waitForTimeout(2000); await shot(C, 'Q16-SETUP', '05-coach-post-open');
  note('post', (await C.locator('body').innerText()).slice(0, 1500).replace(/\n/g, ' | '));
} catch (e) { note('post', 'ERR ' + String(e).split('\n')[0]); }
flush('p4a'); await b.close();
