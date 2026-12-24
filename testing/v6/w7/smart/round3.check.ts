// P296 round 3, functions: no lesson twice running, the second class, jumps without mats, one lesson only, ideas for an age without ideas, the idea of the day after a save. Expected: expected-types.ts.
import { expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import type { AgeBand } from '../../../../src/curriculum';
import { fourWeeks } from '../../../../src/v6/classes/month';
import { ideaOf, moreIdeas, offeredTo, planOf } from '../../../../src/v6/classes/picked';
import { BANDS, COURSES } from './expected';
import { csv, factsOf, pack, rowsOf, STARTED } from './kit';
type S = { id: string; batch_id: string; starts_at: string; ends_at: string };
const DAYS: Record<number, number[]> = { 1: [2], 2: [1, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 7: [0, 1, 2, 3, 4, 5, 6] };
const made = (per: number, weeks: number, skip = 0): S[] => Array.from({ length: weeks }, (_, w) => DAYS[per].map(d => { const a = Date.UTC(2026, 9, 5 + (w + skip) * 7 + d, 10, 30); return { id: `s${w}-${d}`, batch_id: 'b1', starts_at: new Date(a).toISOString(), ends_at: new Date(a + 36e5).toISOString() }; })).flat();
const HOP = /\b(jump|hop|leap|frog|bounc|skip)\w*/gi, words = (x: { stages?: { title: string; steps: string[] }[]; steps?: string[]; title: string; preparation?: string[]; easier?: string; harder?: string }) => [x.title, ...(x.stages ?? []).flatMap(s => [s.title, ...s.steps]), ...(x.preparation ?? []), ...(x.steps ?? []), x.easier ?? '', x.harder ?? ''].join(' ');
it('writes the lessons of 12 weeks, 1 to 7 classes a week', async () => {
  const twice: Record<string, unknown>[] = [], second: Record<string, unknown>[] = [], jumps: Record<string, unknown>[] = [], one: Record<string, unknown>[] = [], none: Record<string, unknown>[] = [], day: Record<string, unknown>[] = []; let groups = 0, off = 0, first4 = 0, starts = 0, wrongStart = 0; const wrong: string[] = [];
  for (const code of COURSES) { const { pack: p } = await pack(code), T = new Map(p.sessionTemplates.map(t => [t.id, t]));
    for (const band of [...BANDS, null] as (AgeBand | null)[]) for (const no of p.physical ? [false, true] : [false]) {
      const about = { band, ...(no ? { lacks: ['mats'] } : {}) };
      for (const per of [1, 2, 3, 4, 5, 7]) for (const start of ['approved', 'not approved', 'approved, first class 8 days later'] as const) { if (start.includes('8 days') && per > 3) continue;
        const ses = made(per, 12, start.includes('8 days') ? 1 : 0), r = rowsOf({ ...about, sessions: ses, started: start === 'not approved' ? null : STARTED }), f = factsOf(r, code, ses[0]), fit = offeredTo(p, f).sessionTemplates.length; if (!fit) continue; groups++;
        const ids = ses.map(s => planOf(p, factsOf(r, code, s), s)?.templateId ?? '-'), rep = ids.flatMap((x, i) => (i && x === ids[i - 1] ? [i + 1] : [])), key = { course: code, age: band ?? 'unknown', noMats: no, perWeek: per, start };
        if (rep.length && fit > 1) twice.push({ ...key, fit, times: rep.length, firstAtClass: rep[0], lesson: ids[rep[0] - 1], first8: ids.slice(0, 8).join(' ') });
        const month = fourWeeks(p, f); if (month) { starts++; if (!month.weeks[0].templateIds.includes(ids[0])) { wrongStart++; wrong.push(`${code} ${band ?? 'unknown'} ${per} ${start}: ${ids[0]}`); }
          if (start === 'approved' && !no && band && per < 4) for (let w = 0; w < 4; w++) for (let k = 0; k < per; k++) { first4++; if (!month.weeks[w].templateIds.includes(ids[w * per + k])) off++; } }
        const t2 = T.get(ids[1]); if (t2 && start !== 'not approved' && per > 1 && per < 4 && !no && /\b(show|concert|makers|everything you (made|learn)|earlier classes|bring it all|showcase|together again|finished|present|perform)/i.test(`${t2.title} ${t2.materials.join(' ')} ${words(t2)}`)) second.push({ ...key, lesson: t2.title, id: t2.id, kit: t2.materials.join(', '), first: T.get(ids[0])?.title, words: words(t2).slice(0, 260) });
        if (per === 2 && start === 'approved') { if (new Set(ids).size === 1 && p.sessionTemplates.length > 1) one.push({ ...key, lesson: ids[0], month: !!month });
          if (p.physical) for (const [kind, list] of [['lesson', offeredTo(p, f).sessionTemplates], ['idea', offeredTo(p, f).activities]] as const) for (const x of list) { const hit = [...new Set(words(x as never).match(HOP) ?? [])]; if (hit.length && (no || true)) jumps.push({ course: code, age: band ?? 'unknown', noMats: no, kind, id: x.id, words: hit.join(' '), line: words(x as never).match(new RegExp(`[^.]*\\b(?:${hit.join('|')})[^.]*`, 'i'))?.[0]?.trim() }); }
        } }
      const ses = made(2, 1), r = rowsOf({ ...about, sessions: ses }), f = factsOf(r, code, ses[0]), idea = ideaOf(p, f, 'c1', '2026-12-24', []), more = moreIdeas(p, f, 'c1', '2026-12-24', [], idea);
      if (!idea) none.push({ course: code, age: band ?? 'unknown', noMats: no, more: more.length });
      let moved = 0, tried = 0; for (const c of ['c1', 'c2', 'c3']) for (let d = 1; d <= 20; d++) { const date = `2027-01-${String(d).padStart(2, '0')}`, a = ideaOf(p, f, c, date, []), others = a ? moreIdeas(p, f, c, date, [], a) : []; for (const o of others) { tried++; if (ideaOf(p, f, c, date, [{ id: o.id, state: 'saved', date, savedOn: date }])?.id !== a!.id) moved++; } }
      if (moved) day.push({ course: code, age: band ?? 'unknown', noMats: no, moved, tried });
    } }
  csv('r3-twice.csv', twice); csv('r3-second.csv', second); csv('r3-jumps.csv', jumps); csv('r3-one.csv', one); csv('r3-no-idea.csv', none); csv('r3-idea-moves.csv', day);
  console.log(`GROUPS ${groups}; twice running ${twice.length}; starts wrong ${wrongStart} of ${starts}: ${wrong.slice(0, 12).join(' | ')}; first four weeks not of the week ${off} of ${first4}; second class closing ${second.length}; one lesson only ${one.length}; no idea ${none.length}; idea moves ${day.length}`);
  expect(groups).toBeGreaterThan(500);
});
