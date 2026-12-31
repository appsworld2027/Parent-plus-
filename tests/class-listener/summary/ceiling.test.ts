// How rich could the summary become at most, before anybody writes a word list (CONTRACT.md, decision 23g)? OUT=<file> writes the figures; WORDS=all counts as if the phone knew every word that is not also a name: no real list can do more. A perfect AI is played as well: it picks only what the answers want and gives the exact quote, never a sentence of its own. It prints counts, reads only the first set of classes, and nothing leaves.
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
vi.mock('../../../listener/summary/words', async load => { const real = await load<typeof import('../../../listener/summary/words')>(); return process.env.WORDS === 'all' ? { ...real, isKnown: (w: string, before = '', behind = '') => real.isKnown(w, before, behind) || !real.isWord(w) } : real; });
import type { ClassSummaryAnswer, Utterance } from '../../../listener/core/types';
import { MORE, summarise } from '../../../listener/summary';
import { cases } from '../../../testing/class-listener/score/load';
import { score } from '../../../testing/class-listener/score/score';
import { gateWith, heard, info } from './support';

const KIDS = ['Advika', 'Nivaan', 'Shanaya', 'Parth', 'Mehul', 'Ritika'], LABEL = /Child [A-Z]{1,2}(?![A-Za-z])/, SEEN = 'not understood';
const PRAISE = /(?<!\p{L})(?:good|great|nice|well done|super|perfect|excellent|brilliant|wonderful|lovely|better|accha|achha|acchi|achhi|shabash|wah|badhiya|kamaal|sundar|अच्छा|अच्छी|अच्छे|शाबाश|वाह|बढ़िया|बढ़िया|कमाल|सुंदर)(?![\p{L}\p{M}])/iu;
const key = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim(), textOf = (u: Utterance) => u.words.map(w => w.text).join(' ');

it.skipIf(!process.env.OUT)('counts', async () => {
  const n: Record<string, number> = {}, add = (k: string, by: number | boolean = 1) => { n[k] = (n[k] ?? 0) + Number(by); };
  for (const c of cases()) {
    const { utterances } = c.words, wanted = c.answers.expected.filter(e => e.needed), at = (ids: string[]) => utterances.filter(u => ids.includes(u.id)), sent = new Set<string>();
    const ideal = gateWith((r): ClassSummaryAnswer => ({ ok: true, engine: 'none', sent: JSON.stringify(r), ms: 0, left: 1, dropped: [], lines: r.passages.flatMap(p => {
      const child = LABEL.exec(p.text)?.[0] ?? null, words = new RegExp(key(p.text).split(/child [a-z]{1,2}(?= |$)/).map(x => x.trim()).filter(Boolean).join('.*'), 'u');
      const hit = c.answers.expected.filter(e => at(e.utterances).some(u => words.test(key(textOf(u)))) && (!e.child || !!child)); for (const e of hit) sent.add(e.id);
      const e = hit.find(x => x.part !== 'important'); return e && e.part !== 'important' ? [{ n: p.n, part: e.part, child: e.part === 'child' ? child : null, text: p.text, quote: p.text }] : [];
    }) } as ClassSummaryAnswer));
    const s = await summarise(c.info, c.words, 'rules', ideal.gate), r = score(c.info, c.words, c.answers, s), ai = score(c.info, c.words, c.answers, await summarise(c.info, c.words, 'groq-feedback', ideal.gate));
    add('stretches', utterances.length); add('notUnderstood', new Set(s.dropped.filter(d => d.why === SEEN).flatMap(d => utterances.filter(u => u.from < d.to! && d.from! < u.to).map(u => u.id))).size);
    add('wrongChildFlagged', r.wrongChild.length); add('inventedFlagged', r.invented.length); add('traps', r.traps.length); add('childLines', s.lines.filter(l => l.part === 'child').length);
    add('drafts', r.parents.found); add('draftsOf', r.parents.of); add('draftsPerfectAi', ai.parents.found); add('passagesSent', ideal.seen.flatMap(x => x.passages).length);
    for (const e of wanted) {
      const found = !r.expected.missed.includes(e.id), safety = e.important && e.important !== 'first-success', kind = safety ? 'safety' : e.important ? 'firstSuccess' : e.part === 'child' ? 'child' : 'class';
      if (!safety) { add('allOf'); add('all', found); add('allPerfectAi', !ai.expected.missed.includes(e.id)); add('allPerfectAiNoChecks', found || sent.has(e.id)); }
      if (e.part === 'child' && at(e.utterances).some(u => PRAISE.test(textOf(u)))) { add('praisedOf'); add('praised', found); }
      add(`${kind}Of`); if (!safety) { add(kind, found); continue; }
      const on = s.lines.filter(l => l.part === 'important' && l.important !== 'first-success' && l.utterances.some(u => e.utterances.includes(u)));
      add(on.some(l => l.important !== 'look') ? 'safetyTop' : on.length ? 'safetyLook' : s.dropped.some(d => d.why === MORE && at(e.utterances).some(u => u.from < d.to! && d.from! < u.to)) ? 'safetyFold' : 'safetyNowhere');
    }
  }
  for (const say of ['blind', 'fresh', 'last'].flatMap(f => readFileSync(new URL(`./${f}-harm.txt`, import.meta.url), 'utf8').trim().split('\n'))) {
    const w = gateWith({ ok: false, code: 'OFFLINE' }), s = await summarise(info({ children: KIDS }), heard(say), 'groq-feedback', w.gate), top = s.lines.filter(l => l.part === 'important' && l.important !== 'first-success');
    add('harm'); add('harmLeaves', w.seen.some(x => x.passages.length)); add('harmTop', top.some(l => l.important !== 'look')); add('harmLook', top.length > 0 && top.every(l => l.important === 'look')); add('harmAsChildLine', s.lines.some(l => l.part === 'child' || l.part === 'parent'));
  }
  writeFileSync(process.env.OUT!, JSON.stringify(n, null, 1)); expect(n.stretches).toBeGreaterThan(0);
}, 90_000);
