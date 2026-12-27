// W7 round 10, lane RTN: a whole journey on the real services with the keyboard only, from Welcome to a cancelled class.
import { test } from '@playwright/test';
import { PASS, classNow, sql, watch } from './real';
import { at, flat, go, heard, listen, round, say, tabTo, type, OUT } from './rti-kit';
const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(new Date())), t = `${h % 12 || 12}${h >= 12 ? 'pm' : 'am'}`;
test('keyboard journey', async ({ page }) => {
  test.setTimeout(290_000); const log = watch(page), email = `rtn-keys${Date.now().toString(36)}@example.test`; await listen(page); let n = 0, last = 0;
  const step = async (name: string, f: () => Promise<any>, o: { round?: boolean } = {}) => { let bad = '', way: any = null; try { way = await f(); } catch (e) { bad = String(e).slice(0, 700); }
    await page.waitForTimeout(500); const focus = await at(page), all = await heard(page).catch(() => []), fresh = all.slice(last); last = all.length; await page.screenshot({ path: `${OUT}k${String(++n).padStart(2, '0')}-${name.replace(/\W+/g, '-')}.png` });
    say('keys', { step: name, bad: bad || undefined, focus: flat(focus), title: await page.title(), url: page.url().split('18092')[1], said: fresh.filter(x => x[1] === 'live').map(x => x[2]), main: fresh.filter(x => x[1] === 'focus' && /^main/.test(x[2])).map(x => x[2]), tabs: way?.way?.length, lost: focus.role === 'NOTHING' }, 700);
    if (o.round) { const r = await round(page); say('rounds', { step: name, ...r }, 100); } if (bad) throw new Error(`${name}: ${bad}`); };
  await page.goto('/'); await page.waitForTimeout(800);
  await step('welcome', () => go(page, /Get started/));
  await step('sign up', async () => { await type(page, 'Email', email); await type(page, 'Password', PASS); await type(page, 'Confirm password', PASS); const r = await go(page, 'Create account', { wait: 2500 }); return r; });
  await step('profile', async () => { await type(page, 'Name', 'Ananya Rao'); await go(page, 'Drawing & Art', { wait: 300 }); say('keys', { chip: flat(await at(page)) }); await go(page, 'Female', { wait: 300 }); say('keys', { radio: flat(await at(page)) }); return go(page, 'Continue', { wait: 2000 }); });
  await step('academy', () => go(page, 'Continue', { wait: 2000 }));
  await step('schedule', async () => { await go(page, /Text$/, { wait: 400 }); say('keys', { afterText: flat(await at(page)) }); await type(page, 'Your schedule', `Mon Tue Wed Thu Fri Sat Sun ${t} Beginners`); return go(page, 'Read my schedule', { wait: 1500 }); });
  await step('week', () => go(page, 'Confirm my week', { wait: 6000 }));
  await step('build', () => go(page, /profile is ready/, { wait: 1500 }));
  await step('page ready', () => go(page, /Looks good/, { wait: 1500 }));
  await step('personalise', () => go(page, 'Continue to Today', { wait: 2500 }));
  await step('students', () => go(page, /^👥/));
  await step('add students', () => go(page, /Add students$/));
  await step('typed', async () => { await type(page, 'Student names', 'Aarav\nMira S\nKabir'); await page.keyboard.press('Tab'); const r = await go(page, 'Add these students', { wait: 2500 }); return r; });
  say('keys', { classNow: classNow(email, 10).length, kids: sql(`select count(*) from students s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0] });
  await page.reload(); await page.waitForTimeout(2500); last = 0;
  await step('today', async () => null, { round: true });
  await step('classes', () => go(page, /^📅/), { round: true });
  await step('class', () => go(page, /^Open Beginners/), { round: true });
  await step('attendance', () => go(page, /^Attendance/), { round: true });
  await step('mark', async () => { for (let i = 0; i < 3; i++) { await go(page, /^Present/, { wait: 200 }); say('keys', { mark: flat(await at(page)) }); } return go(page, 'Done', { wait: 2500 }); });
  await step('feedback', () => go(page, /^💬/), { round: true });
  await step('steady', async () => { await go(page, 'Steady', { wait: 200 }); say('keys', { steady: flat(await at(page)) }); return go(page, 'Preview message', { wait: 2000 }); }, { round: true });
  await step('approve', () => go(page, 'Approve and send', { wait: 3000 }), { round: true });
  console.log('LOG', log.slice(0, 8).join(' || ')); say('keys', { email });
});
