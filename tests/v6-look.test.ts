// The saved look (V6-R-39, 43): what the shell's `lookStore` reads and saves for the signed-in coach, offline included.
import { describe, expect, it, vi } from 'vitest';
import { createLookStore, createLookService, startRoute, type LookBackend, type LookCache } from '../src/v6/look/service';

const tick = () => new Promise(r => setTimeout(r, 0));
function fakes(start: Partial<{ row: Record<string, string | null> | null; gender: string | null; expertise: string[]; name: string; classes: string[] }> = {}) {
  const server = { row: start.row ?? null as Record<string, string | null> | null, gender: start.gender ?? null, expertise: start.expertise ?? ['drawing'], name: start.name ?? 'Ananya Rao', classes: start.classes ?? [] as string[], saves: [] as Record<string, string | null>[], fail: '' as '' | 'offline' | 'refused' };
  const backend: LookBackend = {
    load: async () => { if (server.fail === 'offline') throw new Error('Failed to fetch'); return { row: server.row, gender: server.gender, expertise: server.expertise, name: server.name, classes: server.classes }; },
    save: async patch => { if (server.fail) return server.fail; server.saves.push(patch); server.row = { ...server.row, ...patch }; return 'saved'; },
  };
  const kept = new Map<string, string>();
  const cache: LookCache = { getItem: async k => kept.get(k) ?? null, setItem: async (k, v) => { kept.set(k, v); }, removeItem: async k => { kept.delete(k); } };
  const timers: (() => void)[] = [];
  const later = (fn: () => void) => { timers.push(fn); return () => { const i = timers.indexOf(fn); if (i >= 0) timers.splice(i, 1); }; };
  return { server, backend, cache, kept, timers, later };
}
const open = async (f: ReturnType<typeof fakes>, userId = 'coach-1') => { const s = createLookStore({ userId, backend: f.backend, cache: f.cache, later: f.later }); await s.load(); return s; };

describe('saving the look to the coach', () => {
  it('the specialisation comes from the class names, never from a question', async () => {
    expect((await open(fakes({ classes: ['Mandala mornings'] }))).get().coach.specialisation).toBe('mandala');
    expect((await open(fakes())).get().coach.specialisation).toBeUndefined();
  });
  it('and it is looked up under the coach’s own subject, not under the subject whose look they borrow', async () => {
    for (const [subject, name, id] of [['painting', 'Watercolour mornings', 'watercolour'], ['calligraphy', 'Brush lettering', 'brush lettering'], ['dance', 'Kathak beginners', 'kathak']])
      expect((await open(fakes({ expertise: [subject], classes: [name] }))).get().coach.specialisation, subject).toBe(id);
  });
  it('a choice is saved, and a second device reads it', async () => {
    const f = fakes(); const phone = await open(f);
    phone.put({ theme: 'drawing.ink-night' }); expect(phone.get().choices.theme).toBe('drawing.ink-night');
    await tick(); expect(phone.get().save).toBe('saved');
    expect((await open({ ...f, cache: fakes().cache })).get().choices.theme).toBe('drawing.ink-night');
  });
  it('only what changed is sent', async () => {
    const f = fakes({ row: { tone: 'friendly', font: 'clean' } }); const s = await open(f);
    s.put({ tone: 'friendly', font: 'classic', theme: null }); await tick();
    expect(f.server.saves).toEqual([{ font: 'classic' }]);
  });
  it('offline: the choice is kept, says it is not saved, and saves by itself later', async () => {
    const f = fakes(); const s = await open(f); f.server.fail = 'offline';
    s.put({ tone: 'professional' }); await tick();
    expect([s.get().choices.tone, s.get().save]).toEqual(['professional', 'unsaved']);
    f.server.fail = ''; f.timers.shift()!(); await tick();
    expect([s.get().save, f.server.row?.tone]).toEqual(['saved', 'professional']);
  });
  it('an unsaved choice survives closing the app and is sent on the next opening', async () => {
    const f = fakes(); const s = await open(f); f.server.fail = 'offline';
    s.put({ font: 'classic' }); await tick(); s.close();
    const again = await open(f); expect([again.get().choices.font, again.get().save]).toEqual(['classic', 'unsaved']);
    again.close();
    f.server.fail = '';
    expect((await open(f, 'coach-2')).get().choices.font).toBeUndefined();
    expect([...f.kept.keys()]).toEqual(['v6look']); // one copy on a device: another coach's replaces it
    const back = await open(f); expect(back.get().choices.font).toBeUndefined();
  });
  it('a text size kept on the phone from before V6.5 is dropped: not shown, not sent, and it holds no other choice back (CHG-26)', async () => {
    const f = fakes(); f.kept.set('v6look', JSON.stringify({ userId: 'coach-1', row: { textSize: 'L', tone: 'friendly' }, coach: { name: 'Ananya', subjects: ['drawing'], gender: 'F' }, pending: { textSize: 'S', font: 'classic' } }));
    const s = await open(f); await tick(); expect([f.server.saves, s.get().save]).toEqual([[{ font: 'classic' }], 'saved']); s.put({ textSize: 'L' }); await tick(); expect(f.server.saves).toHaveLength(1); expect(s.get().choices).not.toHaveProperty('textSize'); expect(f.kept.get('v6look')).not.toContain('textSize');
  });
  it('a choice made while another is being saved is not lost', async () => {
    const f = fakes(); let release = () => {}; const save = f.backend.save;
    f.backend.save = vi.fn(async p => { if (!f.server.saves.length) await new Promise<void>(r => { release = r; }); return save(p); });
    const s = await open(f); s.put({ tone: 'friendly' }); await tick(); s.put({ tone: 'professional' }); release(); await tick(); await tick();
    expect([f.server.row?.tone, s.get().save]).toEqual(['professional', 'saved']);
  });
  it('a choice the database refuses is dropped, not retried for ever', async () => {
    const f = fakes(); const s = await open(f); f.server.fail = 'refused';
    s.put({ tone: 'friendly' }); await tick();
    expect([s.get().choices.tone, s.get().save, f.timers.length]).toEqual([undefined, 'refused', 0]);
  });
});

describe('what the shell is given', () => {
  const service = (f: ReturnType<typeof fakes>) => createLookService({ backend: () => f.backend, cache: f.cache, later: f.later });
  it('first name, subjects in the coach’s order, gender and the saved ids', async () => {
    const f = fakes({ expertise: ['football', 'drawing'], gender: 'M', name: '  Rahul Verma ', row: { tone: 'friendly' } });
    expect(await service(f).store.load('coach-1')).toEqual({ coach: { name: 'Rahul', subjects: ['football', 'drawing'], gender: 'M' }, saved: { tone: 'friendly' } });
  });
  it('offline at opening: the last known coach and look', async () => {
    const f = fakes({ expertise: ['football'], gender: 'M', row: { tone: 'friendly' } }); await service(f).store.load('coach-1'); await tick();
    f.server.fail = 'offline';
    expect(await service(f).store.load('coach-1')).toMatchObject({ coach: { subjects: ['football'], gender: 'M' }, saved: { tone: 'friendly' } });
  });
  it('save keeps the choice and reports whether it reached the account', async () => {
    const f = fakes(); const s = service(f); await s.store.load('coach-1'); f.server.fail = 'offline';
    await s.store.save('coach-1', { font: 'classic' }); await tick(); expect(s.state().save).toBe('unsaved');
    f.server.fail = ''; s.retry(); await tick(); expect([s.state().save, f.server.row?.font]).toEqual(['saved', 'classic']);
  });
});

describe('opening Make it yours for review', () => {
  it('by ?v6look on the web address, never in production and never without it', () => {
    expect([startRoute('development', '?v6look'), startRoute('preview', '?a=1&v6look=1'), startRoute('production', '?v6look'), startRoute('development', ''), startRoute('development', undefined)])
      .toEqual(['personalise', 'personalise', null, null, null]);
  });
});

// SO-01: signing out leaves no private data on the device, so the coach's name and gender are removed with the rest.
describe('signing out', () => {
  const service = (f: ReturnType<typeof fakes>) => createLookService({ backend: () => f.backend, cache: f.cache, later: f.later });
  it('removes everything kept for this coach, unsent choices included', async () => {
    const f = fakes({ name: 'Ananya Rao', gender: 'F' }); const s = service(f); await s.store.load('coach-1');
    f.server.fail = 'offline'; await s.store.save('coach-1', { tone: 'friendly' }); await tick();
    expect([...f.kept.values()].join()).toContain('Ananya');
    await s.forget(); await tick();
    expect([[...f.kept.keys()], s.state().coach.name, f.timers.length]).toEqual([[], '', 0]);
  });
  it('a session that ended while the app was closed: nothing is open, and the kept copy still goes', async () => {
    const f = fakes({ name: 'Zebulon', gender: 'F' }); await service(f).store.load('coach-1'); await tick();
    expect([...f.kept.values()].join()).toContain('Zebulon');
    await service(f).forget(); await tick(); // the app opened again
    expect([...f.kept.keys()]).toEqual([]);
  });
  it('an answer that arrives after sign-out is not written back', async () => {
    const f = fakes(); const s = service(f); let answer = () => {}; const load = f.backend.load;
    f.backend.load = async () => { await new Promise<void>(r => { answer = r; }); return load(); };
    const loading = s.store.load('coach-1'); await tick(); await s.forget(); answer(); await loading; await tick();
    expect([...f.kept.keys()]).toEqual([]);
  });
  it('a session that ended while the app was closed leaves nothing, though no look is open (review of #746)', async () => {
    const f = fakes({ name: 'Ananya Rao', gender: 'F' }); await service(f).store.load('coach-1'); await tick();
    const reopened = service(f); await reopened.forget(); await tick();
    expect([...f.kept.values()].join()).toBe('');
  });
  it('another coach signing in on the same phone never sees the kept copy, and it is replaced', async () => {
    const f = fakes({ name: 'Ananya Rao', gender: 'F', row: { tone: 'friendly' } }); await service(f).store.load('coach-1'); await tick();
    f.server.fail = 'offline';
    expect(await service(f).store.load('coach-2')).toEqual({ coach: { name: '', subjects: [], gender: '' }, saved: {} });
    expect([...f.kept.values()].join()).not.toContain('Ananya');
  });
  it('a save asked for after signing out writes nothing back', async () => {
    const f = fakes(); const s = service(f); await s.store.load('coach-1'); await s.forget();
    await s.store.save('coach-1', { tone: 'friendly' }); await tick();
    expect([[...f.kept.keys()], f.server.saves]).toEqual([[], []]);
  });
  it('a save waiting for the first load is dropped when the coach signs out meanwhile', async () => {
    const f = fakes(); const s = service(f); let answer = () => {}; const load = f.backend.load;
    f.backend.load = async () => { await new Promise<void>(r => { answer = r; }); return load(); };
    const loading = s.store.load('coach-1'); const saving = s.store.save('coach-1', { tone: 'friendly' }); await tick();
    await s.forget(); answer(); await loading; await saving; await tick();
    expect([[...f.kept.keys()], f.server.saves]).toEqual([[], []]);
  });
});
