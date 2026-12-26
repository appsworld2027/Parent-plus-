import { test } from 'vitest'; import { writeFileSync } from 'node:fs';
import { PACK_LOADERS } from '../../../src/curriculum/registry'; import { HELD_LOADERS } from '../../../src/curriculum/packs/held'; import { courseErrors } from '../../../src/curriculum/check';
import { PACK_MANIFESTS } from '../../../src/curriculum/packs/manifests'; import { getPack } from '../../../src/curriculum';
test('scan', async () => { const out: string[] = []; const log = (s: string) => out.push(s);
  const codes = Object.keys(PACK_MANIFESTS);
  for (const c of codes) { let p: any = await ((PACK_LOADERS as any)[c] ?? (HELD_LOADERS as any)[c])?.(); p = p?.default ?? p ?? getPack(c as never); if (!p?.sessionTemplates) { log(`?? ${c}`); continue; }
    log(`## ${c} v${p.version} physical=${p.physical} held=${!!p.held} errors=${courseErrors(p).length} lessons=${p.sessionTemplates.length} acts=${p.activities.length}`);
    if (p.physical) for (const t of p.sessionTemplates) { const mid = t.stages.filter((s: any) => s.kind !== 'close').flatMap((s: any) => s.steps).join(' '); if (!/water|drink/i.test(mid)) log(`NOWATER ${c} ${t.id}`); }
    for (const h of p.homeTasks ?? []) { const adult = /grown-?up|adult|parent|family|mum|dad|someone at home|coach|together|someone/i.test(h.text); if (h.ageBands.includes('3-5')) log(`HOME35 ${adult ? 'ok ' : 'NOADULT'} ${h.id} [${h.ageBands}] ${h.text}`); else if (p.physical && !adult) log(`HOMEMOVE noadult ${h.id} [${h.ageBands}] ${h.text}`); }
    for (const a of p.activities) if (!p.physical && a.supervised !== true) log(`UNSUP ${c} ${a.id} kit=${a.equipment.join('/')}`);
    for (const t of p.sessionTemplates) if (!t.levels.includes('beginner')) log(`LEVEL ${c} ${t.id} ${t.levels} [${t.ageBands}]`);
  }
  writeFileSync(process.env.OUT!, out.join('\n'));
});
