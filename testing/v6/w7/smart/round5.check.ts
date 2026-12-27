// P296 round 5: the words of each coach type under the doors of Growth, on At a glance and in the empty places, over 28 days; the three steps. Expected: expected-batch8.ts.
import { expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { loadCoachTypeWords } from '../../../../src/library';
import { doorIdea, emptyLine } from '../../../../src/v6/coachType';
import { stepsFor, tipToday } from '../../../../src/v6/growth/ideas';
import { loadPack } from '../../../../src/curriculum';
const days = Array.from({ length: 28 }, (_, i) => `2027-01-${String(i + 1).padStart(2, '0')}`);
it('words', async () => { const all = await loadCoachTypeWords(), out: string[] = [], pack = await loadPack('chess' as never);
  for (const [id, e] of Object.entries(all)) { const door = new Map<string, number>(), tips = new Map<string, number>(); let none = 0, twice = 0, last = '';
    for (const date of days) { const d = doorIdea(e, { coachId: 'c1', date, history: [] }); if (d) { const k = `${d.door}: ${d.text}`; door.set(k, (door.get(k) ?? 0) + 1); } else none++; const t = tipToday(pack, e, { coachId: 'c1', date, stage: 7 as never, coachType: id as never }); if (t) { const k = `${t.course ? 'course' : 'type'}: ${t.text}`; tips.set(k, (tips.get(k) ?? 0) + 1); if (k === last) twice++; last = k; } }
    out.push(`## ${id} (days without a door line ${none}; same tip two days running ${twice})`, ...[...door].map(([k, n]) => `  door ${n}x ${k}`), ...[...tips].filter(([k]) => k.startsWith('type')).map(([k, n]) => `  tip ${n}x ${k}`), `  course tips ${[...tips].filter(([k]) => k.startsWith('course')).length}`, ...['students', 'classes', 'inbox', 'fees', 'feedback'].map(p => `  empty ${p}: ${(x => x ? `${x.title} | ${x.text} -> ${x.goTo ?? '-'}` : '-')(emptyLine(e, p, 0))}`), ...e.growthIdeas.filter(g => !['observe', 'sim', 'opps', 'kit', 'page', 'card', 'creative', 'share'].includes(g.goTo ?? '')).map(g => `  unsaid: ${g.title} -> ${g.goTo ?? '-'}`)); }
  for (const code of ['chess', 'yoga', 'cricket', 'swimming', 'hindi', 'general']) { const p = await loadPack(code as never), seen = new Set(days.map(date => stepsFor(p, { coachId: 'c1', date, weekdays: [1, 3], room: { bands: ['6-8'], free: 3 } as never, history: [] }).map(s => s.idea?.title ?? s.step).join(' + '))); out.push(`STEPS ${code}: ${seen.size} ways, ${[...seen].slice(0, 3).join(' || ')}`); }
  out.push('STEPS weekend coach: ' + stepsFor(pack, { coachId: 'c1', date: days[0], weekdays: [0, 6], room: { bands: [], free: 0 } as never, history: [] }).map(s => s.step).join(' + ')); console.log(out.join('\n')); expect(out.length).toBeGreaterThan(60); });
