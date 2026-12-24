// Lane RTC: every shipped course against every class band, and class names against the band read from them.
import { it } from 'vitest';
import { PACK_LOADERS } from '../../../src/curriculum/registry';
import { agesOfClass, youngestInName } from '../../../src/curriculum';
import { fourWeeks } from '../../../src/v6/classes/month';
import { todaySafePack } from '../../../src/experience';
it('months', async () => {
  for (const code of Object.keys(PACK_LOADERS)) { const p = (await (PACK_LOADERS as any)[code]()) as any, safe = new Set(todaySafePack(p).sessionTemplates.map(t => t.id));
    for (const band of ['3-5', '6-8', '9-12', '13+', undefined] as const) { const m = fourWeeks(p, band); if (!m) { console.log(code, band, 'NONE'); continue; } const src = p.roadmaps.find((r: any) => r.id === m.id);
      const bad = m.weeks.flatMap(w => w.templateIds).filter(id => band && !p.sessionTemplates.find((t: any) => t.id === id).ageBands.includes(band)); const thin = m.weeks.flatMap((w, i) => { const gone = src.weeks[i].templateIds.filter((x: string) => !w.templateIds.includes(x)); return gone.length ? [`${w.theme}: dropped ${gone}`] : []; }); const unsafe = !band && p.physical ? m.weeks.flatMap(w => w.templateIds).filter(id => !p.sessionTemplates.find((t: any) => t.id === id).ageBands.includes('3-5')) : [];
      if (bad.length || thin.length || unsafe.length || !band) console.log(code, band ?? 'unknown', m.id, 'wrong band:', bad.join() || '-', '| words of a dropped lesson:', thin.join('; ') || '-', '| not for 3-5:', unsafe.join() || '-', p.physical ? `| gate lets ${safe.size}/${p.sessionTemplates.length}` : ''); } }
  for (const n of ['Toddlers', 'Tiny Tots', 'Little ones', 'Little Stars', 'Mini Movers', 'Junior batch', 'Juniors', 'Kids', 'Babies', 'Mommy and me', 'Mother & toddler', 'Preschool', 'Pre-K', 'Nursery', 'Playgroup', 'Bal Vihar', 'Under 5', 'U-7', '3+', '3 to 5 yrs', 'Ages 3–5', 'Ages 6-8', 'Ages 9-12', 'Teens', 'Age 4', '4 year olds', 'Mon 3-5pm', 'Batch 2', 'Sr KG', 'Jr. KG', 'Grade 1', 'Class 3', 'Group 5-6', 'Beginners', 'Toddlers & Teens', '5 & up', 'शिशु', 'Small kids']) console.log('NAME', n, '->', youngestInName(n), agesOfClass({ className: n }) ?? 'unknown');
  console.log('MIX teens with a child of 4:', agesOfClass({ className: 'Teens', studentAges: [4, 14] }), '| no name, 4 and unknown:', agesOfClass({ className: 'Sunshine', studentAges: [4, null] }) ?? 'unknown', '| no name, 4 and 10:', agesOfClass({ className: 'Sunshine', studentAges: [4, 10] }));
});
