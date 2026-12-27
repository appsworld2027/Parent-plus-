// Lane RTO: 13444, 13443, 13419, 13421, 13432 over all 27 subjects. EXPECTED (written first): the roadmap's title and line name this course and no other; Ideas has the course's ideas; Try this shows easier and harder; a sport lesson of more than 30 minutes has a water break;
// Topic, Next step and Try at home come from the lesson of the class that is on now.
import { test } from '@playwright/test';
import { b, sql } from './real';
import { academyOf, enter, home, ideas, keep, make, phone, say, shot, st, userOf, words } from './rto-kit';
const CODES = (process.env.CODES ?? 'drawing,phonetics,gymnastics,football,painting,craft,calligraphy,sketching,spoken_english,hindi,storytelling,music,singing,chess,maths,dance,yoga,swimming,skating,martial_arts,cricket,badminton,tennis,basketball,handwriting,tuition,general').split(',');
const SPORT = ['gymnastics', 'football', 'skating', 'martial_arts', 'cricket', 'badminton', 'tennis', 'basketball', 'dance', 'yoga'];
const setup = async (p: any) => { if (!st().all) await make(p, 'all', ['Drawing & Art']); else await enter(p, st().all); const m = st().all; return { u: userOf(m), ac: academyOf(m) }; };
const body = (t: string) => t.replace(/ \| (YOUR|Your) 4.*/, '');
test('all', async ({ browser }) => { test.setTimeout(560_000); const p = await phone(browser), { u, ac } = await setup(p), pics = 'drawing,hindi,chess,swimming,cricket,maths,general,yoga'.split(',');
  for (const c of CODES) { sql(`update coach_profile set expertise=array['${c}'] where user_id='${u}'`); sql(`update batches set name='Ages 9-12' where academy_id='${ac}'`); await home(p);
    try { const card = (await words(p)).match(/[^|]*\| (4 weeks[^|]*|A ready plan to build[^|]*)/)?.[0] ?? 'no road card'; await p.getByRole('button', { name: /(Explore|Open) →$/ }).last().click(); await p.waitForTimeout(1100); const t = await words(p); say('road', c, '||', t.split(' | ').slice(1, 3).join(' | '), '|| today:', card, '|| weeks', (t.match(/Week \d \| [^|]*/g) ?? []).map(x => x.slice(9)).join(' / ')); if (pics.includes(c)) await shot(p, `road-${c}`);
      await home(p); await ideas(p); say('all-ideas', c, (await words(p)).split('Activities & inspiration | ')[1]); await home(p); await b(p, /Try this today/).first().click(); await p.waitForTimeout(1000); const y = await words(p); say('all-try', c, y.match(/(EASIER|HARDER) \| [^|]*/g)?.join(' ; ') ?? 'NO WAYS', '||', y.slice(0, 160)); if (pics.includes(c)) await shot(p, `try-${c}`, true);
    } catch (e) { say('road', c, '!!', String(e).split('\n')[0]); } }
});
test('water', async ({ browser }) => { test.setTimeout(560_000); const p = await phone(browser), { u, ac } = await setup(p); const id = sql(`select id from class_sessions where academy_id='${ac}' and starts_at>now() order by starts_at limit 1`)[0];
  for (const c of (process.env.WATER ?? 'gymnastics,football,skating,badminton,yoga').split(',')) for (const n of [60, 35, 30, 240]) { sql(`update coach_profile set expertise=array['${c}'] where user_id='${u}'`); sql(`update class_sessions set ends_at=starts_at+interval '${n} min' where id='${id}'`); await home(p); await p.getByRole('button', { name: /open plan/i }).first().click(); await p.waitForTimeout(1200); const t = await words(p); say('water', c, n, 'WATER', String((t.match(/[^.|]*[Ww]ater[^.|]*/g) ?? []).map(x => x.trim()).join(' ; ') || 'NONE'), '||', t.slice(0, 1500)); if (n === 60) await shot(p, `water-${c}`, true); }
  sql(`update class_sessions set ends_at=starts_at+interval '60 min' where id='${id}'`);
});
void SPORT; void body; void keep;
