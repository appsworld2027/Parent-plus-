// P303-B: for which ages the course wrote the ideas that stood on the screen (QA-DEF-14460).
import { test } from '@playwright/test';
import { check } from './b-kit';
test('ages of the shown ideas', async () => { const { default: _d, ...m } = await import('../../../src/curriculum/packs/phonetics') as Record<string, any>; const pack = Object.values(m).find((x: any) => x?.activities) as any; check('IDEA ages phonetics', true, { ideas: pack.activities.filter((a: any) => ['Sound bingo', 'Sound memory', 'Trace and say', 'Mouth mirror'].includes(a.title)).map((a: any) => [a.title, a.ageBands]), all: [...new Set(pack.activities.flatMap((a: any) => a.ageBands))], lessons: [...new Set(pack.sessionTemplates.flatMap((a: any) => a.ageBands))] }); });
