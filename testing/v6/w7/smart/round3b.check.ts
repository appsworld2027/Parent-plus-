// P296 round 3: which words each of the 13 coach types really gets on V6's screens (Today's step, empty state, At a glance's tip, growth ideas), from the library in the app.
import { it } from 'vitest';
import { loadCoachTypeWords } from '../../../../src/library';
import { nextStep, emptyLine } from '../../../../src/v6/coachType';
import { tipOf } from '../../../../src/v6/growth/ideas';
import { loadPack } from '../../../../src/curriculum';
const ROLE: Record<string, { owns: boolean; grows: boolean }> = { invited: { owns: false, grows: false }, academy_admin: { owns: false, grows: true }, assistant: { owns: false, grows: false } };
it('words per type', async () => {
  const all = await loadCoachTypeWords(), out: string[] = [];
  for (const [id, e] of Object.entries(all)) { const r = ROLE[id] ?? { owns: true, grows: true };
    out.push(`## ${id}`);
    for (const stage of [2, 4, 5, 6, 9, 12]) { const s = nextStep(e, stage, { ...r, hasClasses: stage !== 2 && stage !== 4, session: stage === 2 || stage === 4 ? null : 'x' }); out.push(`  s${stage}: ${s ? `${s.title} | ${s.text} -> ${s.to}` : 'V6 words / none'}`); }
    out.push(`  empty: ${emptyLine(e, 'students', 2)?.title ?? '-'}`, `  tips ${e.tips.length} growth ${e.growthIdeas.length} empty places ${[...new Set(e.emptyStates.map(x => (x as { place?: string }).place))].join()}`); }
  for (const code of ['phonetics', 'drawing', 'football', 'gymnastics']) { const pack = await loadPack(code as never); for (const stage of [5, 7]) { const by: Record<string, string[]> = {};
    for (const id of Object.keys(all)) { const seen = new Set<string>(); for (let d = 1; d <= 28; d++) seen.add(tipOf(pack, { coachId: 'c1', date: `2027-01-${String(d).padStart(2, '0')}`, stage: stage as never, coachType: id as never }) ?? 'none'); (by[[...seen].map(x => x.slice(0, 40)).sort().join(' / ')] ??= []).push(id); }
    out.push(`TIP ${code} s${stage}: ${Object.keys(by).length} different sets`, ...Object.entries(by).map(([k, v]) => `   ${v.join(',')}: ${k.slice(0, 330)}`)); } }
  console.log(out.join('\n'));
});
