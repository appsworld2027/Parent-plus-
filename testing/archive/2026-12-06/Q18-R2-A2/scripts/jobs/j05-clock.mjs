// Clock-shift: academy Asia/Kolkata, device in another zone, 23:59 and 00:01 IST on a normal day, month end and year end.
import { shot, text, toClasses, BASE } from '/home/claude/qa-q34/testing/2026-12-06/Q18-R2-A2/scripts/lib.mjs';
export default async function ({ newPage, pw, email }) {
  const runs = [['2026-12-06T18:29:00Z', 'America/Los_Angeles', 'dec06-2359ist'], ['2026-12-06T18:31:00Z', 'America/Los_Angeles', 'dec07-0001ist'], ['2026-12-31T18:29:00Z', 'Europe/London', 'dec31-2359ist'], ['2026-12-31T18:31:00Z', 'Europe/London', 'jan01-0001ist']];
  for (const [time, tz, tag] of runs) {
    const s = await newPage({ tz }); const p = s.page;
    try {
      await p.clock.install({ time: new Date(time) });
      await p.goto(BASE); await p.getByRole('button', { name: 'Sign in', exact: true }).waitFor({ timeout: 40000 });
      await p.getByRole('textbox', { name: 'Email address' }).fill(email); await p.getByLabel('Password', { exact: true }).fill(pw);
      await p.getByRole('button', { name: 'Sign in', exact: true }).click();
      await p.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 45000 }); await p.waitForTimeout(3000);
      const td = await text(p); console.log('TODAY', tag, tz, JSON.stringify((td.match(/[^\n]*(Mon|Tue|Wed|Thu|Fri|Sat|Sun|Dec|Jan|today|Today|Good|evening|morning|night)[^\n]*/g) || []).slice(0, 10)));
      await shot(p, 'Q39-clock-' + tag + '--today');
      await toClasses(p); const sc = await text(p); const i = sc.indexOf('Add a class');
      console.log('SCHED', tag, sc.slice(Math.max(0, i - 900), i + 500).replace(/\n/g, ' | ').slice(0, 1400));
      await shot(p, 'Q39-clock-' + tag + '--schedule');
    } catch (e) { console.log('CLOCKFAIL', tag, String(e).split('\n')[0]); await shot(p, 'Q39-clock-' + tag + '--fail').catch(() => {}); console.log((await text(p).catch(() => '')).slice(0, 500).replace(/\n/g, ' | ')); }
    console.log('LOG', tag, JSON.stringify({ f: s.log.failed.slice(0, 6), c: s.log.console.slice(0, 4) }));
    await s.ctx.close();
  }
}
