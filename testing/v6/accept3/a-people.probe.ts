// P303 A: rule 46, the character follows the first subject and the gender in ring, card, poster, WhatsApp, page snapshot.
import { test } from '@playwright/test';
import { check, home, into, kit, make, menu, people, phone, shot } from './a-kit';
const W: [string, string, string, RegExp | null][] = [['df', 'drawing', 'F', /character-drawing-female/], ['pm', 'phonetics', 'M', /character-phonetics-male/], ['gf', 'gymnastics', 'F', /character-gymnastics-female/], ['fm', 'football', 'M', /character-football-male/], ['fn', 'football', '', null], ['cf', 'cricket', 'F', /character-cricket-female|character-football-female/], ['ch', 'chess', 'M', null]];
for (const part of [W.slice(0, 4), W.slice(4)]) test('R46 ' + part[0][0], async ({ browser }) => {
  const s = make<Record<string, { email: string }>>('a46' + part[0][0], `w={}\nfor t,x,g in ${JSON.stringify(part.map(x => x.slice(0, 3)))}:\n  o=coach('a46'+t,'Ravi Menon',(x,'drawing' if x!='drawing' else 'football'),g or None); b=batch(o,'Squad'); weekly(o,b,[1,3]); w[t]=o\nout(OUT,**w)`);
  for (const [k, , , want] of part) { const p = await phone(browser); await into(p, s[k].email); const got: Record<string, string[]> = { ring: await people(p) }; await shot(p, `R46-${k}-today`);
    for (const [n, x] of [['card', /Digital card/], ['poster', /Poster/], ['wa', /WhatsApp/]] as const) { await kit(p, x); got[n] = await people(p); await shot(p, `R46-${k}-${n}`); }
    check(`R46 ${k}`, Object.values(got).every(v => want ? v.length >= 1 && v.every(x => want.test(x)) : v.length === 0), got); await p.context().close(); }
});
