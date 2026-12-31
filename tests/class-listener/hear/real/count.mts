// Counts what RealShrutiTest wrote: wrong words, words added, times and marks.  node count.mts <folder of sounds.mts>
import { readFileSync, readdirSync } from 'node:fs'; import { join } from 'node:path';
import { countWords, sameWords } from '../../../../testing/v6/ai-measure/count.ts';
import { howWell, mark } from '../../../../admin/voice-lab/doubt/doubts.ts';
const S = process.argv[2], J = (f: string) => JSON.parse(readFileSync(f, 'utf8')), notes = J('testing/v6/ai-measure/notes.json'), same = sameWords(notes.same), list = new Map<string, any>(J(join(S, 'list.json')).map((x: any) => [x.id, x]));
const all = readdirSync(S).filter(f => f.startsWith('heard-')).map(f => J(join(S, f))).sort((a, b) => a.how.localeCompare(b.how)), sum = (a: number[]) => a.reduce((n, x) => n + x, 0), text = (r: any) => r.words.map((w: any) => w.text).join(' ');
for (const h of all) {
  const rows = h.rows.map((r: any) => ({ ...r, x: list.get(r.id) })), line: string[] = [];
  for (const kind of ['note', 'class']) for (const language of ['en', 'hi', 'mixed']) for (const room of ['quiet', 'noisy']) {
    const g = rows.filter((r: any) => r.x.kind === kind && r.x.language === language && r.x.room === room).map((r: any) => countWords(r.x.notes.map((n: any) => n.text).join(' '), text(r), same)); if (!g.length) continue;
    const pairs = g.flatMap((c: any) => c.pairs); line.push(`${kind} ${language} ${room}: ${sum(g.map((c: any) => c.wrong))} of ${sum(g.map((c: any) => c.words))} (${pairs.filter((p: string) => p.startsWith('(nothing)')).length} added, ${pairs.filter((p: string) => p.endsWith('(nothing)')).length} lost)`);
  }
  const cls = rows.filter((r: any) => r.x.kind === 'class'), c = cls.map((r: any) => countWords(r.x.notes.map((n: any) => n.text).join(' '), text(r), same)), words = cls.flatMap((r: any) => r.words.map((w: any) => ({ ...w, r })));
  const inside = words.filter((w: any) => w.r.x.notes.some((n: any) => (w.from + w.to) / 2 > n.from - .3 && (w.from + w.to) / 2 < n.to + .3)).length;
  const marks = cls.map((r: any) => howWell(mark({ engine: 'shruti', text: text(r), pieces: [], words: r.words.map((w: any) => ({ ...w, timed: 'engine' })), ms: 0, firstMs: null, lagMs: null } as any, [], { loudAt: r.loud } as any, notes.children, 3, true), r.x.notes.map((n: any) => n.text).join(' ')));
  console.log(`\n## ${h.how}\n  classes: ${sum(c.map((x: any) => x.wrong))} wrong of ${sum(c.map((x: any) => x.words))}; ${sum(cls.map((r: any) => r.parts.length))} stretches\n  ${line.join('\n  ')}\n  nobody speaks: ${[...new Set(rows.filter((r: any) => r.x.language === 'none').map((r: any) => r.x.room))].map(room => { const g = rows.filter((r: any) => r.x.language === 'none' && r.x.room === room); return `${room} ${sum(g.map((r: any) => r.words.length))} words in ${g.filter((r: any) => r.words.length).length} of ${g.length}`; }).join(', ')}\n  words inside a spoken note: ${inside} of ${words.length}\n  marks at step 3: wrong and marked ${sum(marks.map((m: any) => m.wrongMarked))}, wrong and not marked ${sum(marks.map((m: any) => m.wrongMissed))}, right but marked ${sum(marks.map((m: any) => m.rightMarked))}\n  ${(h.ms / 1000 / h.seconds).toFixed(3)} s per second of sound, longest call ${h.longestCallMs} ms, most memory ${h.memoryMb} MB`);
}
// Times: the same word heard in the note alone and in the class, as it lies in the class.
const alone = all.find(h => h.how === 'whole'); if (alone) for (const h of all) { const off: number[] = [];
  for (const r of h.rows) { const x = list.get(r.id); if (x.kind !== 'class') continue; for (const n of x.notes) { const a = alone.rows.find((y: any) => y.id === n.id).words, b = r.words.filter((w: any) => w.from >= n.from - .5 && w.to <= n.to + .5); let j = 0; for (const w of a) { const k = b.findIndex((v: any, i: number) => i >= j && i < j + 4 && v.text === w.text); if (k >= 0) { off.push(Math.abs(b[k].from - n.from - w.from)); j = k + 1; } } } }
  off.sort((a, b) => a - b); console.log(`times, ${h.how}: ${off.length} words compared, half within ${off[off.length >> 1].toFixed(2)} s, 95 of 100 within ${off[Math.floor(off.length * .95)].toFixed(2)} s, most ${off.at(-1)!.toFixed(2)} s`); }
