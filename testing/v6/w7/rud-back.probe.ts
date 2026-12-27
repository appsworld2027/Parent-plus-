// Lane RUD, QA-DEF-13740. EXPECTED (written first): cancelled and told, put back on without the message reaching families: the class says they have not been told and offers Tell parents, now, after a reload, on a second phone and next day; told once, the note goes. Where families never read "cancelled" nothing is owed. Only the owner may tell.
import { test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { back, card, cancel, cut, day, drop, enterOff, family, go, got, into, move, my, of, openSheet, phone, pic, say, SEND, state, tell, text } from './rud-kit';
test('fails, then told', async ({ browser }) => { test.setTimeout(200_000); const v = my('s1'), p = await phone(browser); await into(p, v.owner);
  await day(p, 'Fri'); await cancel(p, 'b-off'); say('db', of(v.b, 'Fri')); await drop(p, SEND); await back(p, 'b-fail'); say('db', of(v.b, 'Fri'), 'families', got(v.b)); await p.unrouteAll();
  await p.reload(); await p.waitForTimeout(1500); await day(p, 'Fri'); await pic(p, 'b-reload'); say('after reload', await card(p));
  const p2 = await phone(browser); await into(p2, v.owner); await day(p2, 'Fri'); await pic(p2, 'b-second'); say('second phone', await card(p2)); await p2.context().close();
  const p3 = await phone(browser); await p3.clock.install({ time: new Date(Date.now() + 12 * 3600_000) }); await into(p3, v.owner).catch(e => say('next day in', String(e).slice(0, 100))); await day(p3, 'Fri'); await pic(p3, 'b-nextday'); say('next day', await card(p3), (await text(p3)).slice(0, 160)); await p3.context().close();
  for (const [n, m] of [['coach', v.coach], ['admin', v.admin]] as const) { const q = await phone(browser); await into(q, m).catch(e => say(n, String(e).slice(0, 100))); await day(q, 'Fri'); await pic(q, 'b-' + n); say(n, await card(q), (await text(q)).slice(-260)); await q.context().close(); }
  const off = await phone(browser); await enterOff(off, v.owner); await pic(off, 'b-v6off'); say('v6 off', (await text(off)).slice(0, 500)); await off.context().close();
  await tell(p, 'b-told'); say('db', of(v.b, 'Fri'), 'families', got(v.b)); await day(p, 'Fri'); say('after telling', await card(p));
  await cancel(p, 'b-off2'); say('db', of(v.b, 'Fri'), 'families', got(v.b)); await back(p, 'b-on2'); say('db', of(v.b, 'Fri'), 'families', got(v.b));
  const f = await family(browser, v.pm); await pic(f, 'b-family'); say('family', (await text(f)).slice(0, 900)); });
test('neighbours', async ({ browser }) => { test.setTimeout(240_000); const v = my('s2'), p = await phone(browser); await into(p, v.owner); const n = () => got(v.b).length;
  // never told, put back: nothing owed
  await day(p, 'Sat'); await drop(p, SEND); await cancel(p, 'n-off-untold'); say('db', of(v.b, 'Sat'), n()); await p.unrouteAll(); await back(p, 'n-on-nothing'); say('db', of(v.b, 'Sat'), 'families', got(v.b));
  // moved and told, cancelled and told, put back with the message lost, told
  await day(p, 'Sun'); await move(p, 'n-moved', '6:15 PM'); await day(p, 'Sun'); await cancel(p, 'n-moved-off'); await drop(p, SEND); await back(p, 'n-moved-on'); await p.unrouteAll(); say('db', of(v.b, 'Sun')); await tell(p, 'n-moved-told'); say('db', of(v.b, 'Sun'), 'families', got(v.b));
  // cancelled and told, on untold, cancelled untold, on: still owed
  await day(p, 'Mon'); await cancel(p, 'n-m1'); await drop(p, SEND); await back(p, 'n-m2'); await cancel(p, 'n-m3'); await back(p, 'n-m4'); await p.unrouteAll(); say('db', of(v.b, 'Mon')); await tell(p, 'n-m5'); say('db', of(v.b, 'Mon'), 'families', got(v.b));
  // a certain child's name stops the message
  await day(p, 'Tue'); await cancel(p, 'n-c1'); execFileSync('python3', ['testing/v6/w7/rud_kid.py', 's2', 'Pm Rao']); await day(p, 'Tue'); await openSheet(p, /Put the class back/); await pic(p, 'n-c2'); say('certain name before', await cut(p)); await go(p, 'n-c3', /^Put/); say('db', of(v.b, 'Tue'), 'families', got(v.b)); await p.reload(); await day(p, 'Tue'); await openSheet(p, /^Tell parents/); await pic(p, 'n-c4'); say('tell, certain name', await cut(p)); say('all', state(v.b)); });
