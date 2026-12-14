// V4P-W1-39: in-app typed event bus (ARCHITECTURE.md section 14). A failing listener never blocks the others or the sender.
import { describe, expect, it } from 'vitest';
import { createEventBus, EVENT_TYPES } from '../../src/experience';

describe('experience events', () => {
  it('starts with the four W1 events (W2.11 adds five more; full list in contracts/experience.contract.test.ts)', () => {
    expect(EVENT_TYPES.slice(0, 4)).toEqual(['BatchCreated', 'SessionTaught', 'PagePublished', 'PersonaChanged']);
  });
  it('delivers to listeners of that type only and supports unsubscribe', () => {
    const bus = createEventBus();
    const seen: string[] = [];
    const off = bus.on('BatchCreated', e => seen.push(`a:${e.batchId}`));
    bus.on('SessionTaught', e => seen.push(`t:${e.sessionId}`));
    bus.emit({ type: 'BatchCreated', batchId: 'b1' });
    off();
    bus.emit({ type: 'BatchCreated', batchId: 'b2' });
    bus.emit({ type: 'SessionTaught', sessionId: 's1', batchId: 'b1' });
    expect(seen).toEqual(['a:b1', 't:s1']);
  });
  it('a throwing listener is counted and the next listener still runs (batch save never fails because of enrichment)', () => {
    const bus = createEventBus();
    let ran = false;
    bus.on('BatchCreated', () => { throw new Error('enrichment down'); });
    bus.on('BatchCreated', () => { ran = true; });
    expect(bus.emit({ type: 'BatchCreated', batchId: 'b1' })).toEqual({ delivered: 1, failed: 1 });
    expect(ran).toBe(true);
  });
  it('rejects an unknown event type', () => {
    expect(() => createEventBus().emit({ type: 'Hack' } as never)).toThrow(/Unknown event/);
  });
});
