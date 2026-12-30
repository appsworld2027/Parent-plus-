// What the Results tab works out: the list of runs, the file for a spreadsheet, whether a choice can be saved, and emptying the device (VL-F-01 to VL-F-05).
import { expect, it, vi } from 'vitest';
import { cell, csvOf, EDITED, emptyDevice, groupsOf, whyNot, type Known } from '../../admin/voice-lab/runs.ts';
import { feedback, keptFeedback, keptTranscript, OPTIONS, recording, SPOKEN, transcript } from '../../testing/voice-lab/support/samples.ts';
import type { Option, Status } from '../../supabase/functions/_shared/voice-lab/contract.ts';

const name = (id: string) => ({ standard: 'Standard', 'groq-whisper': 'Whisper on Groq' } as Record<string, string>)[id] ?? id;
/** Reads a CSV as a spreadsheet does. */
function read(text: string): string[][] { const rows: string[][] = [[]]; let at = text.charCodeAt(0) === 0xfeff ? 1 : 0, now = '', open = false; for (; at < text.length; at++) { const c = text[at]; if (open) { if (c !== '"') now += c; else if (text[at + 1] === '"') { now += '"'; at++; } else open = false; } else if (c === '"') open = true; else if (c === ',') { rows.at(-1)!.push(now); now = ''; } else if (c === '\r' && text[at + 1] === '\n') { rows.at(-1)!.push(now); now = ''; rows.push([]); at++; } else now += c; } return rows.filter(r => r.length); }

it('runs stand under their recording, both newest first; a recording without a run is not there', () => {
  const g = groupsOf([recording({ id: 'a', at: '2026-12-30T09:00:00.000Z' }), recording({ id: 'b' }), recording({ id: 'c', at: '2026-12-30T11:00:00.000Z' })],
    [keptTranscript({ id: 'a1', recording: 'a', at: '2026-12-30T09:01:00.000Z' }), keptTranscript({ id: 'a2', recording: 'a', at: '2026-12-30T09:02:00.000Z', live: true }), keptTranscript({ id: 'b1', recording: 'b' })], [keptFeedback({ id: 'f', transcript: 'a1', at: '2026-12-30T09:03:00.000Z' })], []);
  expect(g.map(x => [x.recording.id, x.runs.map(r => `${r.kind} ${r.id}`)])).toEqual([['b', ['transcript b1']], ['a', ['feedback f', 'live a2', 'transcript a1']]]);
});
it('wrong words only where it was typed what was really said, and never for a failed run or feedback', () => {
  const truth = SPOKEN.replace('brave', 'late'), [g] = groupsOf([recording()], [keptTranscript({ id: 'x', truth }), keptTranscript({ id: 'y' }), keptTranscript({ id: 'z', truth, result: { ok: false, code: 'FULL' } })], [keptFeedback({ transcript: 'x' })], []);
  const of = (id: string) => g.runs.find(r => r.id === id)!; expect(of('x').wrong?.percent).toBe(9); expect(of('y').wrong).toBeNull(); expect(of('z').wrong).toBeNull(); expect(of('fb-1').wrong).toBeNull(); expect(of('z').failed).toBe('The service is full just now. Try again later.');
});
it('the wrong words are those of the engine, also after I corrected the text', () => { const truth = SPOKEN.replace('brave', 'late'), [g] = groupsOf([recording()], [keptTranscript({ truth, corrected: truth })], [], []); expect(g.runs[0].wrong?.wrong).toBe(1); });

it('VL-F-02 a cell that a spreadsheet would calculate is made harmless', () => {
  for (const bad of ['=1+1', '+1', '-1', '@SUM(A1)', '\t=1', '\r=1', '\n=1', '  =1', '＝1', '－1']) expect(read(cell(bad) + '\r\n')[0][0], JSON.stringify(bad)).toBe(`'${bad}`);
  expect(cell('He said "stop", then ran')).toBe('"He said ""stop"", then ran"'); expect(cell(null)).toBe('""'); expect(cell(9)).toBe('"9"');
});
it('VL-F-02 the file read back: one row a run, my ratings and words, Hindi kept, no sound', () => {
  const g = groupsOf([recording()], [keptTranscript({ id: 't', truth: 'मीरा, "ठीक"\nहै', result: { ok: true, ...transcript('=HYPERLINK("x") मीरा') } })], [keptFeedback({ transcript: 't', is: 'ok', note: '-too long' })], []), text = csvOf(g, name), rows = read(text), at = (r: number, h: string) => rows[r][rows[0].indexOf(h)];
  expect(text.charCodeAt(0)).toBe(0xfeff); expect(rows).toHaveLength(3); expect(new Set(rows.map(r => r.length)).size).toBe(1);
  expect([at(1, 'What'), at(1, 'Rating'), at(1, 'Note'), at(1, 'Prompt'), at(1, 'Seconds')]).toEqual(['AI feedback', 'OK', "'-too long", 'Original', '0.8']);
  expect([at(2, 'What'), at(2, 'Recorder'), at(2, 'Engine'), at(2, 'Words heard'), at(2, 'Really said'), at(2, 'Rating')]).toEqual(['Transcript', 'Standard', 'Whisper on Groq', '\'=HYPERLINK("x") मीरा', 'मीरा, "ठीक"\nहै', '']);
  expect(text).not.toMatch(/RIFF|base64|blob:/);
});

it('VL-F-02 the feedback whole: each child by name, next step, not sure about, and dropped lines with the reason', () => {
  const line = (text: string, child: number | null = null) => ({ text, quote: '', from: 0, to: 0, child }), made = keptFeedback({ transcript: 't', result: { ok: true, ...feedback(SPOKEN, { next: [line('Hold for twelve.')], unsure: [line('=Who fell?', 1), line('Somebody ran.')], children: [line('Brave today.', 0), line('Ran fast.', 9), line('Good.')], dropped: [{ part: 'next', text: 'Try a cartwheel.', quote: '', why: 'NO_SOURCE' }, { part: 'children', text: '', quote: 'x', why: 'FORM' }] }) } });
  const rows = read(csvOf(groupsOf([recording()], [keptTranscript({ id: 't' })], [made, keptFeedback({ id: 'bad', transcript: 't', result: { ok: false, code: 'FULL' } })], []), name)), at = (r: string[], h: string) => r[rows[0].indexOf(h)], good = rows.find(r => at(r, 'What') === 'AI feedback' && at(r, 'Result') === 'Done')!;
  expect(at(good, 'Each child')).toBe('Mira: Brave today.\nA child: Ran fast.\nGood.'); expect(at(good, 'Next step')).toBe('Hold for twelve.'); expect(at(good, 'Not sure about')).toBe('Kabir: =Who fell?\nSomebody ran.');
  expect(at(good, 'Dropped lines')).toBe('Try a cartwheel. (Next step: Its words are not in the transcript)\n(empty line) (Each child: It is empty, too long or not in plain English)');
  for (const r of rows.slice(1).filter(r => r !== good)) for (const h of ['Each child', 'Next step', 'Not sure about', 'Dropped lines']) expect(at(r, h)).toBe('');
});
it('VL-F-02 a name, a next step and a dropped line that a spreadsheet would calculate are made harmless too', () => {
  const l = (text: string, child: number | null) => ({ text, quote: '', from: 0, to: 0, child }), row = keptFeedback({ transcript: 't', result: { ok: true, ...feedback(SPOKEN, { children: [l('ran', 0)], next: [l('=1+1', null)], unsure: [l('@SUM(A1)', null)], dropped: [{ part: 'next', text: '+1', quote: '', why: 'NO_SOURCE' }] }) } }); row.input = { ...row.input, inputs: { ...row.input.inputs, names: ['-Mira'] } };
  const [head, made] = read(csvOf(groupsOf([recording()], [keptTranscript({ id: 't' })], [row], []), name)); expect(['Each child', 'Next step', 'Not sure about', 'Dropped lines'].map(h => made[head.indexOf(h)])).toEqual(["'-Mira: ran", "'=1+1", "'@SUM(A1)", "'+1 (Next step: Its words are not in the transcript)"]);
});

const ready: Status = { state: 'ready', why: '' }, opt = (id: string, n = id) => ({ option: { ...OPTIONS.options[0].option, id, name: n } as Option, status: ready });
const known = (over: Partial<Known> = {}): Known => ({ recorders: [opt('standard', 'Standard')], transcribers: [opt('one', 'One'), opt('two', 'Two'), { ...opt('key', 'Keyless'), status: { state: 'needs-key', why: 'No key.' } }, { ...opt('big', 'Big'), status: { state: 'needs-download', why: 'Download first.' } }], feedback: [opt('ai', 'AI')], prompts: [{ id: 'p', name: 'Short', instruction: 'x', at: '' }], cloud: '', ...over });
const whole = { recorder: 'standard', transcriber: 'one', second: 'two', feedback: 'ai', prompt: 'p' };
it('VL-F-04 a whole choice of ready options can be saved; none as second listener and the original prompt too', () => { expect(whyNot(whole, known())).toEqual([]); expect(whyNot({ ...whole, second: null, prompt: null }, known())).toEqual([]); });
it('VL-F-04 each reason why not, in words', () => {
  expect(whyNot({}, known())).toEqual(['Choose a recorder.', 'Choose a transcript engine.', 'Choose an AI.']);
  expect(whyNot({ ...whole, transcriber: 'key' }, known())).toEqual(['Keyless is not ready. No key.']); expect(whyNot({ ...whole, second: 'big' }, known())).toEqual(['Big is not ready. Download first.']);
  expect(whyNot({ ...whole, second: 'one' }, known())).toEqual(['The second listener must be another engine than the first.']);
  expect(whyNot({ ...whole, prompt: EDITED }, known())).toEqual(['Save this prompt under a name first, in the tab AI feedback.']); expect(whyNot({ ...whole, prompt: 'gone' }, known())).toEqual(['This prompt version is no longer there. Choose another one.']);
  expect(whyNot({ ...whole, feedback: 'old' }, known())).toEqual(['“old” is not offered here any more. Choose another one.']);
  expect(whyNot({ ...whole, feedback: 'old', prompt: 'p' }, known({ cloud: 'No connection.', prompts: null }))).toEqual(['“old” could not be checked. No connection.', 'The prompt versions could not be checked. Press “Look again”.']);
});

const device = (over = {}) => { const gone: string[] = [], m = new Map([['voice-lab-inputs', '1'], ['voice-lab-new', '1'], ['other', '1']]); return { gone, m, d: { clear: async () => { gone.push('store'); }, caches: { keys: async () => ['voice-lab-models', 'voice-lab-x', 'app-shell'], delete: async (k: string) => { gone.push(k); return true; } }, keep: { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, removeItem: (k: string) => void m.delete(k) }, forget: () => { gone.push('forget'); }, ...over } }; };
it('VL-F-05 Delete all: store, models, inputs and what is in use; nothing of another page', async () => { const x = device(); expect(await emptyDevice(x.d)).toEqual([]); expect(x.gone.sort()).toEqual(['forget', 'store', 'voice-lab-models', 'voice-lab-x']); expect([...x.m.keys()]).toEqual(['other']); });
it('VL-F-05 one part that fails is named and does not stop the others; a browser without a model store is fine', async () => {
  const x = device({ clear: vi.fn().mockRejectedValue(new Error('no')) }); expect(await emptyDevice(x.d)).toEqual(['the recordings and results']); expect(x.gone).toContain('voice-lab-models'); expect(x.gone).toContain('forget');
  const y = device({ caches: null }); expect(await emptyDevice(y.d)).toEqual([]); const z = device({ caches: { keys: async () => ['voice-lab-models'], delete: async () => false } }); expect(await emptyDevice(z.d)).toEqual(['the downloaded models']);
});
