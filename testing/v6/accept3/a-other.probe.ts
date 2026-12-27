// P303 A: rule 10 (an Other subject always gives the same look and course, and never another subject's lessons).
import { test, type Page } from '@playwright/test';
import { accents, b, check, home, into, make, people, phone, shot, words } from './a-kit';
const SUBJ = { chess: /chess|pawn|rook|king|bishop|board|move/i, cricket: /cricket|bat|bowl|wicket|field/i, craft: /craft|paper|fold|glue|cut|clay/i, swimming: /swim|water|float|pool|kick/i } as const;
const OTHERS: Record<string, RegExp> = { chess: /phonic|letter sound|blend|sketch|goalkeep|cartwheel/i, cricket: /dribbl|goalkeep|phonic|cartwheel|sketch/i, craft: /phonic|dribbl|cartwheel/i, swimming: /cartwheel|phonic|dribbl|sketch/i };
const stage = (p: Page) => p.evaluate(() => [...document.querySelectorAll('stop')].map(e => getComputedStyle(e).stopColor).join());
for (const x of Object.keys(SUBJ) as (keyof typeof SUBJ)[]) test('R10 ' + x, async ({ browser }) => {
  const s = make('a10' + x, `w={}\nfor i in (1,2):\n  o=coach('a10${x}'+str(i),'Kabir Rao',('${x}',),'M'); weekly(o,batch(o,'Beginners'),[1,3,5],at='15:00'); w['c'+str(i)]=o\nout(OUT,**w)`), got: string[][] = [];
  for (const k of ['c1', 'c2']) { const p = await phone(browser); await into(p, s[k].email); const g = [await stage(p), (await accents(p)).band, (await people(p)).join()]; const read = async (n: string) => { const w = (await words(p)).replace(/ \| 🏠.*/, ''); g.push(w); if (k === 'c1') await shot(p, `R10-${x}-${n}`); };
    g.push((await words(p)).replace(/in \d+ h[^|]*/, '').replace(/ \| 🏠.*/, '')); if (k === 'c1') await shot(p, `R10-${x}-today`); await b(p, 'Try this today').first().click(); await p.waitForTimeout(1500); await read('try'); await home(p); await b(p, /Explore Class Activities/i).first().click(); await p.waitForTimeout(1500); await read('ideas'); await home(p); await b(p, /Explore →|awaits|Roadmap|skills plan/).first().click(); await p.waitForTimeout(1500); await read('road'); got.push(g); await p.context().close(); }
  check(`R10 ${x} look twice the same`, got[0].slice(0, 4).join('~') === got[1].slice(0, 4).join('~'), got[0].slice(0, 4)); check(`R10 ${x} course twice the same`, got[0][6] === got[1][6], got[0][6]); console.log('TRY1', got[0][4].slice(0, 500), '\nTRY2', got[1][4].slice(0, 200), '\nIDEAS', got[0][5].slice(0, 700));
  const all = got.flatMap(g => g.slice(4)).join(' | '); check(`R10 ${x} own lessons`, SUBJ[x].test(all), all.match(SUBJ[x])?.[0]); check(`R10 ${x} no other subject`, !OTHERS[x].test(all), all.match(new RegExp('.{60}(' + OTHERS[x].source + ').{40}', 'i'))?.[0] ?? 'none');
});
