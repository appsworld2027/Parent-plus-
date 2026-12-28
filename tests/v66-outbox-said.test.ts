// P358 on train 2 (28 Dec 2026): what is said when something kept earlier has been sent, and what signing out asks about.
import { describe, expect, it } from 'vitest';
import { shipped } from '../src/library';
import { createOutbox, type Item } from '../src/v6/outbox/outbox';
import { sentWords } from '../src/v6/outbox/said';

const item = (kind: string, data: unknown = {}, more: object = {}) => ({ id: kind, kind, key: 'k', owner: 'u1', academy: 'a1', at: 1, tried: false, before: [], data, ...more }) as unknown as Item;
describe('what is said when something kept earlier has been sent', () => {
  it('a recording is never announced as students', () => { expect(sentWords(item('capture'), shipped)).toBeNull(); });
  it('a tick says nothing; the others have words of their own', () => {
    expect(sentWords(item('tick'), shipped)).toBeNull(); expect(sentWords(item('review'), shipped)).toBe('Class review saved');
    expect(sentWords(item('students', { kids: [1] }), shipped)).toBe('1 student added'); expect(sentWords(item('students', { kids: [1, 2] }), shipped)).toBe('2 students added');
    expect(sentWords(item('something new'), shipped), 'a kind nobody thought of').toBeNull();
  });
});
describe('signing out', () => {
  const box = (rows: Item[]) => { let raw: string | null = JSON.stringify(rows); return createOutbox({ store: { read: async () => raw, write: async (s: string) => { raw = s; }, remove: async () => { raw = null; } }, lock: async (_: string, f: () => Promise<any>) => f(), online: () => false, user: async () => 'u1', senders: {} } as unknown as Parameters<typeof createOutbox>[0]); };
  it('asks about the words of a refused recording, also when its notice was tapped', async () => {
    for (const kind of ['capture', 'review']) expect(await box([item(kind, {}, { refused: true, told: true })]).unsent('u1'), kind).toBe(true);
    expect(await box([item('students', { kids: [] }, { refused: true, told: true })]).unsent('u1')).toBe(false);
  });
});
