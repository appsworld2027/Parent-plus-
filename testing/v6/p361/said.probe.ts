// P361 retest of 15161 on v6.6/check-step e044c49ac: what a video's words become when saved.
import { writeFileSync } from 'node:fs'; import { it } from 'vitest'; import { shipped } from '../../../src/library';
/** Loaded when it runs: the check step is not in v6.6/join yet, and the type check of this branch must not ask for it. */
const MODEL = '../../../src/v6/record/check/model';
it('15161', async () => {
  const { saveRequest, startValues, useSaid } = await import(/* @vite-ignore */ MODEL) as Record<string, (...a: any[]) => any>;
  const kids = [{ id: 'k1', name: 'Aarav', shown: 'Aarav' }], a: any = { class: { sessionId: 's', batchId: 'b', name: 'X', startsAt: '2026-12-21T10:30:00Z', reviewed: false }, kids, activities: [], skills: [], pack: 'drawing', fromReview: false };
  const t: any = { id: 'c', mode: 'video', blob: new Blob(['x']), uri: 'blob:1', sound: new Blob(['x']), seconds: 9, fromFile: false }; let n = 0; const save = (v: any) => saveRequest(v, t, a, { academy: 'ac', t: shipped as any, everyone: kids as any, newId: () => `n${n++}` });
  const base: any = { ...startValues(t, a, {}), said: 'TELLMARK my mum shouted at me. We ran to the wall.' }, out: string[] = []; const say = (ok: boolean, w: string, s?: unknown) => { const l = `${ok ? 'ok ' : 'BAD'} A02 ${w}${s ? ` -> ${JSON.stringify(s)}` : ''}`; out.push(l); if (!ok) console.log(l); }; const lines = (r: any) => [...r.lines, ...r.reflections].map((l: any) => [l.source, l.edited ?? null, l.body]);
  for (const purpose of ['class', 'student', 'me', 'keep']) { const who = purpose === 'student' ? ['k1'] : []; const v = { ...base, purpose, who, words: 'Good energy today.' };
    const r = save(v); say(!JSON.stringify(r).includes('TELLMARK'), `${purpose}: not taken over, nothing of it is sent`); const u = save(useSaid(v)); const l = lines(u); say(purpose === 'keep' ? l.length === 0 : l.every(x => (/TELLMARK|ran to the wall/.test(x[2]) ? x[0] === 'said' : x[0] === 'moment')) && l.length > 1, `${purpose}: taken over is "said", typed is "moment"`, l);
    if (purpose !== 'keep') { const w = { ...useSaid(v), words: 'Good energy today.\nTELLMARK her mum shouted at me loudly. We ran to the wall.' }, e = lines(save(w)); say(e.some(x => x[0] === 'said' && /loudly/.test(x[2])), `${purpose}: taken over and changed stays "said"`, e); const twice = lines(save(useSaid(useSaid(v)))); say(twice.filter(x => x[0] === 'moment').every(x => !/TELLMARK/.test(x[2])), `${purpose}: tapped twice`, twice); const cut = lines(save({ ...useSaid(v), words: 'my mum shouted' })); say(cut.every(x => x[0] === 'said'), `${purpose}: only a piece is left`, cut); } }
  writeFileSync('testing/results/2026-12-28/Q361-v66-privacy/evidence/a-said.txt', out.join('\n') + '\n');
});
