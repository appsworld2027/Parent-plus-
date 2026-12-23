// The V6 look service (V6-R-04, 05, 34, 39, 43, 46; V6-ACT-12 to 17, 19): one place that turns the coach's saved ids into the look.
import { describe, expect, it, vi } from 'vitest';
import { createLookStore, lookFor, patchFor, type LookBackend, type LookCache } from '../src/v6/look/service';

const tick = () => new Promise(r => setTimeout(r, 0));
function fakes(start: Partial<{ row: Record<string, string | null> | null; gender: string | null; expertise: string[] }> = {}) {
  const server = { row: start.row ?? null as Record<string, string | null> | null, gender: start.gender ?? null, expertise: start.expertise ?? ['drawing'], saves: [] as Record<string, string | null>[], fail: '' as '' | 'offline' | 'refused' };
  const backend: LookBackend = {
    load: async () => { if (server.fail === 'offline') throw new Error('Failed to fetch'); return { row: server.row, gender: server.gender, expertise: server.expertise }; },
    save: async patch => { if (server.fail) return server.fail; server.saves.push(patch); server.row = { ...server.row, ...patch }; return 'saved'; },
  };
  const kept = new Map<string, string>();
  const cache: LookCache = { getItem: async k => kept.get(k) ?? null, setItem: async (k, v) => { kept.set(k, v); }, removeItem: async k => { kept.delete(k); } };
  const timers: (() => void)[] = [];
  const later = (fn: () => void) => { timers.push(fn); return () => { timers.splice(timers.indexOf(fn) >>> 0, 1); }; };
  return { server, backend, cache, kept, timers, later };
}
const open = async (f: ReturnType<typeof fakes>, userId = 'coach-1') => { const s = createLookStore({ userId, backend: f.backend, cache: f.cache, later: f.later }); await s.load(); return s; };

describe('the look', () => {
  it('a new coach gets the defaults of the first subject they teach', () => {
    const l = lookFor({ subject: 'football', gender: null, choices: {} });
    expect([l.theme.id, l.palette.id, l.tone, l.font.id, l.textScale]).toEqual(['football.pitch-purple', 'football.lime', 'playful', 'rounded', 1]);
  });
  it('gender sets only the starting avatar, never the theme; the coach can change it', () => {
    const at = (gender: string | null, avatar?: string) => lookFor({ subject: 'drawing', gender, choices: { avatar } });
    expect([at(null).avatar, at('F').avatar, at('M').avatar, at('M', 'f2').avatar]).toEqual(['n1', 'f1', 'm1', 'f2']);
    expect(at('M').theme.id).toBe(at('F').theme.id);
  });
  it('choosing a theme puts the palette back to the first; choosing a palette keeps the theme', () => {
    const now = lookFor({ subject: 'drawing', gender: 'F', choices: { theme: 'drawing.ink-night', palette: 'drawing.rose' } });
    expect(patchFor({ theme: 'drawing.sketchbook' }, now)).toEqual({ theme: 'drawing.sketchbook', palette: 'drawing.mint' });
    expect(patchFor({ palette: 'drawing.gold' }, now)).toEqual({ theme: 'drawing.ink-night', palette: 'drawing.gold' });
    expect(patchFor({ tone: 'friendly' }, now)).toEqual({ tone: 'friendly' });
  });
});

describe('saving the look to the coach', () => {
  it('a choice shows at once and is saved; a second device sees it', async () => {
    const f = fakes(); const phone = await open(f);
    phone.choose({ theme: 'drawing.ink-night' }); expect(phone.get().look.theme.id).toBe('drawing.ink-night');
    await tick(); expect(phone.get().save).toBe('saved');
    const laptop = await open({ ...f, cache: fakes().cache });
    expect(laptop.get().look.theme.id).toBe('drawing.ink-night');
  });
  it('reset clears every choice, on the server too', async () => {
    const f = fakes({ row: { theme: 'drawing.ink-night', palette: 'drawing.rose', tone: 'friendly', textSize: 'L', avatar: 'm2', font: 'classic' }, gender: 'F' });
    const s = await open(f); s.reset(); await tick();
    expect(f.server.row).toEqual({ theme: null, palette: null, avatar: null, tone: null, font: null, textSize: null });
    expect([s.get().look.theme.id, s.get().look.avatar, s.get().look.textScale]).toEqual(['drawing.studio-peach', 'f1', 1]);
  });
  it('offline: the choice stays visible, says it is not saved, and saves by itself later', async () => {
    const f = fakes(); const s = await open(f); f.server.fail = 'offline';
    s.choose({ tone: 'professional' }); await tick();
    expect([s.get().look.tone, s.get().save]).toEqual(['professional', 'unsaved']);
    f.server.fail = ''; f.timers.shift()!(); await tick();
    expect([s.get().save, f.server.row?.tone]).toEqual(['saved', 'professional']);
  });
  it('an unsaved choice survives closing the app and is sent on the next opening, only for that coach', async () => {
    const f = fakes(); const s = await open(f); f.server.fail = 'offline';
    s.choose({ textSize: 'L' }); await tick(); s.close();
    const other = await open(f, 'coach-2'); expect(other.get().look.textScale).toBe(1);
    const again = await open(f); expect([again.get().look.textScale, again.get().save]).toEqual([1.12, 'unsaved']);
    f.server.fail = ''; again.retry(); await tick(); expect(f.server.row?.textSize).toBe('L');
  });
  it('offline at opening: the last known look and subject are shown', async () => {
    const f = fakes({ expertise: ['football'], row: { tone: 'friendly' }, gender: 'M' }); (await open(f)).close(); await tick();
    f.server.fail = 'offline'; const s = await open(f);
    expect([s.get().subject, s.get().look.tone, s.get().look.avatar]).toEqual(['football', 'friendly', 'm1']);
  });
  it('a choice made while another is being saved is not lost', async () => {
    const f = fakes(); let release = () => {}; const save = f.backend.save;
    f.backend.save = vi.fn(async p => { if (!f.server.saves.length) await new Promise<void>(r => { release = r; }); return save(p); });
    const s = await open(f); s.choose({ tone: 'friendly' }); await tick(); s.choose({ tone: 'professional' }); release(); await tick(); await tick();
    expect([f.server.row?.tone, s.get().save]).toEqual(['professional', 'saved']);
  });
  it('a choice the database refuses is dropped, not retried for ever', async () => {
    const f = fakes(); const s = await open(f); f.server.fail = 'refused';
    s.choose({ tone: 'friendly' }); await tick();
    expect([s.get().look.tone, s.get().save, f.timers.length]).toEqual(['playful', 'refused', 0]);
  });
});
