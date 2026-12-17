// 10.14 (P163): guest page events. recordPageEvent never throws, sends only the ref, kind and a safe question key. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
import { recordPageEvent } from '../../src/analytics';

const client = (impl?: (n: string, a: unknown) => unknown) => ({ rpc: vi.fn(async (n: string, a: unknown) => (impl ? impl(n, a) : { data: null, error: null })) });
describe('10.14 recordPageEvent', () => {
  it('a view calls record_page_event_by_ref with the ref and the kind only', async () => {
    const c = client(); expect(await recordPageEvent(c, 'fictional-clay', 'view')).toBe(true);
    expect(c.rpc).toHaveBeenCalledWith('record_page_event_by_ref', { p_ref: 'fictional-clay', p_kind: 'view', p_question: null });
  });
  it('a question sends only a short lower-case key; free text, names or digits become "other"', async () => {
    const c = client();
    await recordPageEvent(c, 'r-ref', 'question', 'fees'); await recordPageEvent(c, 'r-ref', 'question', 'Is Fictional Kid welcome? 9876543210'); await recordPageEvent(c, 'r-ref', 'question');
    expect(c.rpc.mock.calls.map(x => (x[1] as any).p_question)).toEqual(['fees', 'other', 'other']);
  });
  it('failures and a missing client or ref are silent: false, never a throw', async () => {
    expect(await recordPageEvent(client(() => { throw new Error('offline'); }), 'r-ref', 'view')).toBe(false);
    expect(await recordPageEvent(client(() => ({ data: null, error: { message: 'x' } })), 'r-ref', 'view')).toBe(false);
    expect(await recordPageEvent(null, 'r-ref', 'view')).toBe(false); expect(await recordPageEvent(client(), '', 'view')).toBe(false);
  });
});

import { questionKeyForIntent } from '../../src/analytics';
describe('10.14 FAQ intent to counter key', () => {
  it('maps the FAQ intents the stats screen has labels for; everything else, and a question that matched nothing, is "other"', () => {
    expect(['time', 'fees', 'age', 'where', 'seats', 'join'].map(questionKeyForIntent)).toEqual(['timings', 'fees', 'age', 'location', 'batch', 'trial']);
    expect(['learn', 'safety', 'contact', null, undefined, 'Fictional Kid'].map(x => questionKeyForIntent(x as never))).toEqual(['other', 'other', 'other', 'other', 'other', 'other']);
  });
});
