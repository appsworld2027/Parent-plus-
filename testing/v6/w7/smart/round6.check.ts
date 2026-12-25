// P296 round 6: 13615, the idea of the day over 56 days. Expected: expected-856.ts.
import { expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { ideaOf, moreIdeas, offeredTo } from '../../../../src/v6/classes/picked';
import { BANDS, COURSES } from './expected';
import { factsOf, pack, rowsOf, sessionsOf } from './kit';
const DAYS = Array.from({ length: 56 }, (_, i) => new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10));
it('ideas in turn', async () => { let groups = 0, twice = 0, unseen = 0, moved = 0, tried = 0, sameAll = 0; const bad: string[] = [];
  for (const code of COURSES) { const { pack: p } = await pack(code); for (const band of [...BANDS, null]) for (const no of p.physical ? [false, true] : [false]) { const s = sessionsOf(1, 1), f = factsOf(rowsOf({ band, ...(no ? { lacks: ['mats'] } : {}), sessions: s }), code, s[0]), fit = offeredTo(p, f).activities.length; if (!fit) continue; groups++;
    const by = ['c1', 'c2', 'c3', 'c4'].map(c => DAYS.map(d => ideaOf(p, f, c, d, [])?.id)); if (by[0].some((x, i, a) => i && x === a[i - 1]) && fit > 1) { twice++; bad.push(`${code} ${band} fit ${fit}`); }
    if (new Set(by[0]).size < Math.min(fit, 56)) { unseen++; if (unseen < 8) console.log('not all seen', code, band, no, new Set(by[0]).size, 'of', fit); } if (fit > 3 && new Set(by.map(b => b[0])).size === 1) sameAll++;
    // Saved on the day before: does the next day still differ from the day of saving, and does the idea of the day stay?
    const day = DAYS[5], a = ideaOf(p, f, 'c1', day, [])!, more = moreIdeas(p, f, 'c1', day, [], a); for (const o of more) { tried++; if (ideaOf(p, f, 'c1', day, [{ id: o.id, state: 'saved', date: day, savedOn: day }] as never)?.id !== a.id) moved++; } } }
  console.log(`13615 groups ${groups}; same two days running ${twice} ${bad.slice(0, 5)}; not every idea seen in 56 days ${unseen}; idea moved by a save ${moved} of ${tried}; four coaches, one idea ${sameAll}`); expect(groups).toBeGreaterThan(100); });
