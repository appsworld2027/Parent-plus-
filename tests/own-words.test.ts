// QA-DEF-15020: the app's own sentences ("Name five vegetables in Hindi with someone at home.") never raise the question whether a word is a child's name; what the coach wrote is asked about as before (V6-R-27, A8). Fictional names only.
import { describe, expect, it, vi } from 'vitest';
import { ALL_PACK_CODES, loadPack } from '../src/curriculum';
import { shipped } from '../src/library';
import { approvalProblem, namesInNote } from '../src/voice/service';
import { compose, emptyForm, type Form, type Suggested } from '../src/v6/students/model';

vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/roster/service', () => ({ saveStudent: vi.fn() }));
const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Shah' }], HOME = 'Name five vegetables in Hindi with someone at home.';
const idea: Suggested = { topic: 'Vegetables', home: HOME, next: 'Say it in Hindi to a friend' };
const asked = (form: Partial<Form>, offered: Suggested = idea, everyone = kids) => { const m = compose({ ...emptyForm(), next: offered.next, ...form }, offered, null, shipped)!; return namesInNote({ studentId: null, scope: 'batch', text: m.text }, everyone, m.starts, m.own); };

describe('a group note', () => {
  it('asks nothing about what the app itself offered', () => expect(asked({})).toEqual({ certain: false, ask: [] }));
  it('no course has a sentence for home or a next step that asks', async () => {
    const bad: string[] = []; let read = 0;
    for (const code of ALL_PACK_CODES) { const pack = await loadPack(code) as any;
      const homes: string[] = (pack.homeTasks ?? []).map((x: { text: string }) => x.text), nexts: string[] = (pack.feedbackWords ?? []).flatMap((w: { words: string[] }) => w.words).filter((w: string) => /^next:/i.test(w)).map((w: string) => w.replace(/^next:\s*/i, ''));
      for (const s of [...homes.flatMap(home => [{ topic: '', home }, { topic: '', home: shipped('feedback.home-adult', { home }) }]), ...nexts.map(next => ({ topic: '', home: '', next }))]) { read++; const m = compose({ ...emptyForm(), next: (s as Suggested).next }, s, null, shipped)!, found = namesInNote({ studentId: null, scope: 'batch', text: m.text }, [], m.starts, m.own); if (found.ask.length) bad.push(`${code}: ${found.ask.join()} in "${m.text}"`); } }
    expect(read).toBeGreaterThan(200); expect(bad).toEqual([]);
  });
  it('asks as before about what the coach wrote, in every field, also beside the app’s own words', () => {
    expect(asked({ home: 'Practise with Zubin at home.' }).ask).toEqual(['Zubin']); expect(asked({ next: 'work with Zubin' }).ask).toEqual(['Zubin']); expect(asked({ milestone: 'Sang with Hindi' }).ask).toEqual(['Hindi']);
    expect(asked({ home: `${HOME} Then call Zubin` }).ask).toEqual(['Hindi', 'Zubin']); expect(asked({ mode: 'type', text: `We sang. Try at home: ${HOME}` }).ask).toEqual(['Name', 'Hindi']);
  });
  it('a child of the academy in the app’s own words is still found: the database finds it too', () => { const child = [{ id: 'k3', name: 'Hindi Rao' }]; expect(asked({}, idea, child).certain || asked({}, idea, child).ask.length > 0).toBe(true); });
  it('Approve takes the same answer as the preview, and refuses when it is not told whose words they are', () => {
    const m = compose(emptyForm(), idea, null, shipped)!, item = { id: 'n', studentId: null, scope: 'batch' as const, text: m.text, decision: 'approve' as const, flag: null };
    expect(approvalProblem([item], kids, { starts: m.starts, own: m.own, ordinary: { n: [] } })).toBeNull(); expect(approvalProblem([item], kids, { starts: m.starts, ordinary: { n: [] } })).toBe(shipped('names.answer-first'));
  });
});
