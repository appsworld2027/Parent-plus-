// @ts-nocheck -- P351: the first month and the skills of four courses, for the walks (subjects.json)
import { writeFileSync } from 'node:fs'; import { test } from 'vitest'; import { loadPack } from '@tree/src/curriculum/loader.ts';
test('packs', async () => { const out = {}; for (const c of ['drawing', 'phonetics', 'football', 'gymnastics']) { const p = await loadPack(c); out[c] = { weeks: p.roadmaps[0].weeks.slice(0, 4).map(w => w.theme), dims: p.observationDimensions.slice(0, 5) }; } writeFileSync(`${process.env.P351_OUT}/subjects.json`, JSON.stringify(out, null, 1)); });
