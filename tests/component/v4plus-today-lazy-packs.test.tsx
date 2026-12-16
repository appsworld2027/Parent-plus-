// Lane P204 (perf): Today waits only for the packs its first paint uses, not for every subject the coach teaches.
// Found in real Chromium at slow 4G: a coach with batches in ten subjects waited ~350 ms (4x CPU) for ten pack chunks before Today
// could paint, though the feed reads only the primary pack and the next class's batch pack (src/experience/context.ts lines 101-107).
// The other packs still load (warm for the studios), just not on the way to the first paint. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
const loadPack = vi.hoisted(() => vi.fn());
vi.mock('../../src/curriculum', async importOriginal => ({ ...(await importOriginal<typeof import('../../src/curriculum')>()), loadPack }));
import { derivePersona } from '../../src/persona';
import { loadPersonalInput } from '../../src/today/TodayTop';
import { batch, NOW, weekly } from '../v4plus/fixtures';

const batches = [batch('c1', 'Chess Minis'), batch('c2', 'Chess Club 2'), batch('k1', 'Karate Kids'), batch('d1', 'Bharatanatyam Basics'), batch('m1', 'Maths Tuition 5')];
// Only the Karate batch has a class soon, so the next-class card needs karate's pack as well as the primary (chess, two batches).
const sessions = weekly('k1', [1, 3, 5], '16:00', 60, '2026-12-14', 14);
const academy = { id: 'academy-fictional', timezone: 'Asia/Kolkata', role: 'owner' as const };
const deps = { roster: async () => ({ batches, students: [] }), sessions: async () => sessions };

describe('Today first paint waits only for the packs it uses', () => {
  it('resolves while packs for other subjects are still loading, and still asks for them', async () => {
    const persona = derivePersona({ profileName: 'Ananya Rao', batches, role: 'owner' });
    const needed = new Set([persona.primary, persona.batchExpertise.k1]);
    const others = persona.expertise.filter(c => !needed.has(c));
    expect(others.length, 'fixture must have subjects the first paint does not need').toBeGreaterThan(0);
    const never = new Promise(() => {});
    loadPack.mockImplementation((code: string) => (needed.has(code as never) ? Promise.resolve({}) : never));
    const input = await Promise.race([
      loadPersonalInput({ academy, coachName: 'Ananya Rao', now: NOW, heldUpdates: 0, overdueFees: 0 }, deps),
      new Promise<'stuck'>(res => setTimeout(() => res('stuck'), 1000)),
    ]);
    expect(input).not.toBe('stuck');
    const asked = loadPack.mock.calls.map(c => c[0]);
    for (const code of [...needed, ...others]) expect(asked, `pack ${code} is requested`).toContain(code);
  });
});

describe('Today starts the pack loads before the persona read finishes', () => {
  it('the packs the first paint needs are requested while the stored persona is still loading', async () => {
    loadPack.mockReset(); loadPack.mockImplementation(() => Promise.resolve({}));
    const persona = derivePersona({ profileName: 'Ananya Rao', batches, role: 'owner' });
    let release!: (v: unknown) => void;
    const slowPersona = new Promise<never>(res => { release = res as (v: unknown) => void; });
    const run = loadPersonalInput({ academy, coachName: 'Ananya Rao', now: NOW, heldUpdates: 0, overdueFees: 0 },
      { ...deps, persona: () => slowPersona as never });
    await new Promise(r => setTimeout(r, 50)); // roster and schedule are read; the persona read is still pending
    const asked = loadPack.mock.calls.map(c => c[0]);
    expect(asked).toContain(persona.primary);
    expect(asked).toContain(persona.batchExpertise.k1);
    release({ persona: null, declaredCoachType: undefined, prefs: {}, error: 'x' });
    await run;
  });
});
