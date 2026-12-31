// The marks of the coach's voice beside the words (docs/product/class-listener/CONTRACT.md, decision 25). Invented words only.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import type { CoachVoice, Hearing, Recorder, RecorderStatus, Summarise, Transcript } from '../../../listener/core/types.ts';
import { withoutVoices, withVoices } from '../../../listener/modules/coach-voice/voices.ts';
import { summarise } from '../../../listener/summary/index.ts';
import { ID, info, transcript } from '../screens/standin.ts';

const FILE = `${ID}/voices-shruti.json`;
let files: Map<string, string>, words: Transcript, asked: string[][], state: RecorderStatus['state'], sample: string | null, ready: boolean, gives: (id: string) => 'coach' | 'unsure' | 'other', during: () => void;
beforeEach(() => { files = new Map(); { const t = transcript(12 * 60); words = { ...t, utterances: t.utterances.map(u => ({ ...u, voice: null })) }; } asked = []; state = 'idle'; sample = 's1'; ready = true; gives = id => (id === 'u1' ? 'other' : id === 'u2' ? 'unsure' : 'coach'); during = () => undefined; });
const recorder = { status: async () => ({ state, classId: null }), read: async (id: string, n: string) => files.get(`${id}/${n}`) ?? null, write: async (id: string, n: string, t: string) => { files.set(`${id}/${n}`, t); } } as unknown as Recorder;
const voice: CoachVoice = { state: async () => ({ ready, enrolled: sample !== null, why: null, sample }), enrol: async () => ({ ok: true, why: null }), remove: async () => undefined,
  mark: async (_id, list) => { asked.push(list.map(x => x.id)); during(); return Object.fromEntries(list.map(x => [x.id, gives(x.id)])); } };
const plain = { transcript: async () => words, cancel: async () => undefined } as unknown as Hearing;
const settle = async () => { for (let i = 0; i < 400; i++) await Promise.resolve(); };
const opened = async (h = withVoices(plain, recorder, voice)) => { const t = await h.transcript(ID, 'shruti'); await settle(); return t!; };
const marksOf = (t: Transcript) => t.utterances.map(u => u.voice);

describe('the marks stand beside the words', () => {
  it('the words come at once without marks; the next time every stretch has its own', async () => {
    const before = JSON.stringify(words), h = withVoices(plain, recorder, voice);
    expect(new Set(marksOf(await opened(h)))).toEqual(new Set([null]));
    const t = await opened(h); expect(marksOf(t).slice(0, 4)).toEqual(['coach', 'other', 'unsure', 'coach']); expect(marksOf(t)).not.toContain(null);
    expect(t.utterances.map(u => ({ ...u, voice: null }))).toEqual(words.utterances); expect(JSON.stringify(words)).toBe(before); expect([...files.keys()]).toEqual([FILE]);
  });
  it('nothing is measured twice, also after hearing the class again: only what is new', async () => {
    await opened(); expect(asked.flat()).toHaveLength(60); await opened(); expect(asked.flat()).toHaveLength(60);
    words = { ...words, utterances: [...words.utterances, { ...words.utterances[0], id: 'new', from: 900, to: 904 }] }; await opened(); expect(asked.at(-1)).toEqual(['new']);
  });
  it('asked twice at once, it measures once', async () => { const h = withVoices(plain, recorder, voice); await Promise.all([opened(h), opened(h)]); expect(asked.flat()).toHaveLength(60); });
  it('another part of the hearing is left as it is', async () => { const h = withVoices(plain, recorder, voice); expect(h.cancel).toBe(plain.cancel); });
});

describe('no guess, and no trace of a deleted sample', () => {
  it('without a sample there are no marks and nothing is measured', async () => { sample = null; expect(marksOf(await opened())).not.toContain('coach'); expect(asked).toEqual([]); expect(files.size).toBe(0); });
  it('marks of a deleted or an older sample are not shown', async () => { await opened(); sample = null; expect(new Set(marksOf(await opened()))).toEqual(new Set([null])); sample = 's2'; expect(new Set(marksOf(await opened()))).toEqual(new Set([null])); expect(asked.flat()).toHaveLength(120); });
  it('a sample that is deleted meanwhile: its marks are not written', async () => { during = () => { sample = null; }; await opened(); expect(files.size).toBe(0); expect(asked).toHaveLength(1); });
  it('while a class is recorded nothing is measured, and it stops when one begins', async () => { state = 'recording'; await opened(); expect(asked).toEqual([]); state = 'idle'; during = () => { state = 'silenced'; }; await opened(); expect(asked).toHaveLength(1); state = 'idle'; during = () => undefined; await opened(); expect(new Set(asked.flat()).size).toBe(60); });
  it('on a phone that cannot do it any more the marks that are there stay', async () => { await opened(); ready = false; expect(marksOf(await opened())).toContain('coach'); });
  it.each(['', '{', '[]', '{"sample":"s1"}', '{"sample":"s1","voices":{"u0":"Mira"}}'])('a broken file of marks shows nothing false: %s', async t => { files.set(FILE, t); expect(new Set(marksOf(await opened()))).toEqual(new Set([null])); });
  it('when it fails the words are there all the same', async () => {
    const broken = { ...voice, mark: async () => { throw new Error('x'); } }, dead = { ...voice, state: async () => { throw new Error('x'); } };
    for (const v of [broken, dead]) { const t = await opened(withVoices(plain, recorder, v)); expect(t.utterances).toEqual(words.utterances); } expect(files.size).toBe(0);
  });
  it('no class, no words: nothing to mark', async () => { const none = { transcript: async () => null } as unknown as Hearing; expect(await withVoices(none, recorder, voice).transcript(ID, 'shruti')).toBeNull(); expect(asked).toEqual([]); });
});

describe('a mark makes and removes no line of a summary', () => {
  it('the summary is the same with and without marks, also when every stretch is marked as somebody else', async () => {
    const said = ['Mira did a good forward roll', 'Kabir fell and hurt his knee', 'Everybody make a line please', 'Well done Zoya that was a very good balance'];
    const t = (v: 'other' | null): Transcript => ({ ...words, utterances: said.map((s, i) => ({ id: `u${i}`, from: i * 8, to: i * 8 + 4, voice: v, words: s.split(' ').map((text, k) => ({ text, from: i * 8 + k * 0.5, to: i * 8 + k * 0.5 + 0.4, score: 0.9, doubtful: false })) })) });
    const run = async (s: Summarise, v: 'other' | null) => { const { ms: _, ...rest } = await s(info(), t(v), 'rules', {} as never); return rest; };
    const bare = await run(summarise, null); expect(bare.lines.length).toBeGreaterThan(1); expect(await run(withoutVoices(summarise), 'other')).toEqual(bare); expect(await run(withoutVoices(summarise), null)).toEqual(bare);
  });
});

describe('what was measured is what the phone uses', () => {
  const kotlin = (f: string) => readFileSync(`listener/modules/coach-voice/android/src/main/java/expo/modules/listenercoachvoice/${f}`, 'utf8');
  it('the thresholds in Kotlin are those of the measurement', () => {
    const rule: Record<string, { coach: number; other: number }> = JSON.parse(readFileSync('tests/class-listener/coach-voice/measure/rule.json', 'utf8'));
    const rows = [...kotlin('core/Rule.kt').matchAll(/Row\(([\w.]+), ([\d.]+), ([\d.]+)\)/g)].map(m => [m[1], Number(m[2]), Number(m[3])]);
    expect(rows).toEqual([['5.0', rule['3 to 5 s'].coach, rule['3 to 5 s'].other], ['10.0', rule['5 to 10 s'].coach, rule['5 to 10 s'].other], ['Double.MAX_VALUE', rule['over 10 s'].coach, rule['over 10 s'].other]]);
  });
  it('the module writes no log and no sound', () => { for (const f of ['core/Rule.kt', 'core/Take.kt', 'core/Sample.kt', 'core/Model.kt', 'core/Broke.kt', 'CoachVoices.kt', 'ListenerCoachVoiceModule.kt']) expect(kotlin(f), f).not.toMatch(/\bLog\.|println|printStackTrace|\.wav|\.aac|SharedPreferences/); expect(kotlin('CoachVoices.kt')).toContain('SpeakerEmbeddingExtractorConfig(file.path, 2, false,'); });
});
