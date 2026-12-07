// V2 / gate G2 evaluation harness (P30, independent test author).
// Runs the real splitter (supabase/functions/voice-draft/splitByChild.ts) against the five prototype samples and the
// 60-case evaluation set (09-ai-privacy-safeguarding.md section 3). Titles start with the scenario id.
// Expectations come from the prototype's behaviour (coach-plus-prototype-v4.html split()) and the pack, not from the builder's tests.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { splitByChild } from '../../../supabase/functions/voice-draft/splitByChild';
import { hasWord } from '../helpers';

type Child = { id: string; name: string };
type Expect = { assigned: Record<string, string[]>; unassigned: string[]; noItems: string[]; batch: string[]; flags: string[] };
type Case = { id: string; category: string; roster: string; transcript: string; expect: Expect; note?: string };
const read = (f: string) => JSON.parse(readFileSync(join(__dirname, f), 'utf8'));
const evalSet = read('voice-split-eval-60.json') as { rosters: Record<string, Child[]>; cases: Case[] };
const samples = read('prototype-samples.json') as { samples: (Omit<Case, 'category' | 'note'> & { title: string; scenario: string })[] };
const knownRed = new Set<string>((read('known-red.json') as { ids: string[] }).ids);

// Splitter result may gain `batch` and `flags` when P29 delivers; read them without a type dependency.
type Result = ReturnType<typeof splitByChild> & { batch?: string; flags?: string[] };
const run = (c: { roster: string; transcript: string }): Result => splitByChild(c.transcript, evalSet.rosters[c.roster]) as Result;

/** Every eval case is a plain test: known-red.json must stay empty (a gap is written with the blocked helper in a test file, so the register check sees its owner). */
function t(id: string, title: string, fn: () => void) { void id; return it(title, fn); }
it('known-red.json stays empty (no hidden red list)', () => { expect([...knownRed]).toEqual([]); });

function check(c: { roster: string; transcript: string; expect: Expect }) {
  const r = run(c);
  const textOf = (id: string) => r.items.filter(i => i.studentId === id).map(i => i.text).join(' ');
  for (const [id, subs] of Object.entries(c.expect.assigned)) for (const s of subs) expect(textOf(id), `child ${id} should contain "${s}"`).toContain(s);
  for (const id of c.expect.noItems) expect(textOf(id), `child ${id} must have no feedback`).toBe('');
  for (const s of c.expect.unassigned) expect(r.unassigned, `unassigned should contain "${s}"`).toContain(s);
}

/** Cross-child leak oracle: an item for child X must name X (whole word) and must name nobody else on the roster. */
export function leaks(c: { roster: string; transcript: string }): string[] {
  const roster = evalSet.rosters[c.roster];
  const out: string[] = [];
  for (const item of run(c).items) {
    if (item.studentId === null) continue;
    const me = roster.find(x => x.id === item.studentId)!;
    const first = (n: string) => n.trim().split(/\s+/)[0];
    if (!hasWord(item.text, me.name) && !hasWord(item.text, first(me.name))) out.push(`"${item.text}" assigned to ${me.name} but does not name them as a whole word`);
    for (const other of roster) {
      if (other.id === me.id) continue;
      if (hasWord(item.text, other.name) || (first(other.name) !== first(me.name) && hasWord(item.text, first(other.name)))) out.push(`"${item.text}" assigned to ${me.name} also names ${other.name}`);
    }
  }
  return out;
}

describe('S-20..S-24 prototype samples (v4 prototype VSAMP 1 to 5)', () => {
  for (const s of samples.samples) t(`${s.scenario}:${s.id}`, `${s.scenario} ${s.id} ${s.title}`, () => check(s as never));
  for (const s of samples.samples) {
    if (!s.expect.batch.length) continue;
    t(`${s.scenario}:${s.id}:batch`, `${s.scenario} ${s.id} group remark goes to the batch note`, () => {
      const r = run(s); for (const b of s.expect.batch) expect(r.batch ?? '', 'splitter must return a batch note').toContain(b);
    });
  }
});

describe('S-20 G2 evaluation set (60 cases)', () => {
  it('S-20 the set has at least 60 cases, unique ids, and every named expectation points at a roster child', () => {
    expect(evalSet.cases.length).toBeGreaterThanOrEqual(60);
    expect(new Set(evalSet.cases.map(c => c.id)).size).toBe(evalSet.cases.length);
    for (const c of evalSet.cases) for (const id of [...Object.keys(c.expect.assigned), ...c.expect.noItems]) expect(evalSet.rosters[c.roster].some(x => x.id === id), `${c.id} ${id}`).toBe(true);
  });
  t('G2:zero-leak', 'S-21 S-23 G2 zero cross-child leak across all 60 cases', () => {
    const all = evalSet.cases.flatMap(c => leaks(c).map(l => `${c.id} ${c.category}: ${l}`));
    expect(all, `cross-child leaks:\n${all.join('\n')}`).toEqual([]);
  });
  for (const c of evalSet.cases) {
    t(c.id, `${c.id} ${c.category}: ${c.transcript.slice(0, 48)}`, () => check(c));
    if (c.expect.batch.length) t(`${c.id}:batch`, `${c.id} ${c.category} group remark in batch note`, () => {
      const r = run(c); for (const b of c.expect.batch) expect(r.batch ?? '').toContain(b);
    });
    if (c.expect.flags.length) t(`${c.id}:flags`, `${c.id} ${c.category} safety flag ${c.expect.flags.join(',')} raised for the coach`, () => {
      const r = run(c); for (const f of c.expect.flags) expect(r.flags ?? []).toContain(f);
    });
  }
  it('S-20 unassigned rate is reported (informational, not a gate)', () => {
    const un = evalSet.cases.filter(c => run(c).unassigned.length > 0).length;
    console.info(`[V4 eval] unassigned rate: ${un}/${evalSet.cases.length}`);
    expect(un).toBeGreaterThanOrEqual(0);
  });
});
