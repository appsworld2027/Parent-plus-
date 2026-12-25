// Lane P7H: does the app say that this child could not be checked? The app's own rule (src/shared/ownSpelling.ts notChecked, childNames.ts namesIn) on what the server told in p7_pairs.py. W7_BUILD=<checkout>.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
const W = process.env.W7_BUILD!;
test('said or silent', async () => { const { notChecked, NOTHING_KNOWN } = await import(/* @vite-ignore */ `${W}/src/shared/ownSpelling.ts`), { namesIn, knowSpellings, childNamesOf, forgetNames } = await import(/* @vite-ignore */ `${W}/src/shared/childNames.ts`);
  let silent = 0, all = 0; for (const x of JSON.parse(readFileSync('/tmp/w7/svc/pairs.json', 'utf8'))) { forgetNames(); if (x.told.said.length) knowSpellings(x.told.said, 'a'); const n = { stopped: 0, said: 0, silent: [] as string[], unread: 0 };
    for (const k of x.kids) { all++; const a = namesIn(k.text, childNamesOf(x.kids)); if (a.certain || a.ask.length) n.stopped++; else if (notChecked(k.text, x.kids, x.told).includes(k.id)) n.said++; else { n.silent.push(k.name); silent++; } if (notChecked(k.text, x.kids, NOTHING_KNOWN).includes(k.id)) n.unread++; }
    console.log(`${x.way} | ${x.step} | of ${x.kids.length}: stopped by the app ${n.stopped}, said "could not check" ${n.said}, SILENT ${n.silent.length} ${n.silent.join(' ')} | when the spellings cannot be read, said ${n.unread}`); }
  forgetNames(); console.log(`== silent ${silent} of ${all}`); const kid = [{ id: 'a', name: 'आयशा' }]; expect(notChecked('She sang', kid, { scripts: [], said: [] })).toEqual(['a']); expect(notChecked('आज गाया', kid, { scripts: [], said: [] })).toEqual([]); });
