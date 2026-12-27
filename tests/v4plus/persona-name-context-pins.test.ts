// P147 LOW follow-ups on #477 (via P148): pin loadNameContext's academy filter and its fail-closed catch, and pin how App.tsx
// wires the display-name context into both settings entries. Fictional data only.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadNameContext } from '../../src/persona';

type Res = { data: unknown; error: unknown };
// A fake client that answers students only for the right academy filter, so a missing or wrong filter changes the result.
function fake(byAcademy: Record<string, string[]>, profile: Res = { data: { name: 'Ria Kapoor' }, error: null }) {
  const calls: [string, string, unknown][] = [];
  const client = {
    from: (table: string) => {
      let filter: [string, unknown] | null = null;
      const result = (): Res => table === 'provider_profiles' ? profile
        : filter && filter[0] === 'academy_id' ? { data: (byAcademy[String(filter[1])] ?? []).map(name => ({ name })), error: null }
        : { data: Object.values(byAcademy).flat().map(name => ({ name })), error: null };
      const b: Record<string, unknown> = {};
      b.select = () => b;
      b.eq = (c: string, v: unknown) => { calls.push([table, c, v]); filter = [c, v]; return b; };
      b.maybeSingle = () => Promise.resolve(result());
      b.then = (ok: (x: Res) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(result()).then(ok, bad);
      return b;
    },
  };
  return { client, calls };
}

describe('loadNameContext pins (service.ts)', () => {
  it('reads only the given academy\'s learners (academy_id filter)', async () => {
    const f = fake({ a1: ['Ria Sharma'], a2: ['Zoya Khan'] });
    expect(await loadNameContext(f.client, 'u1', 'a1')).toEqual({ roster: ['Ria Sharma'], profileName: 'Ria Kapoor' });
    expect(f.calls).toContainEqual(['students', 'academy_id', 'a1']);
    expect(f.calls).toContainEqual(['provider_profiles', 'user_id', 'u1']);
  });
  it('a client that throws gives null (fail closed), never an empty roster', async () => {
    const boom = { from: () => { throw new Error('offline'); } };
    expect(await loadNameContext(boom, 'u1', 'a1')).toBeNull();
    const rejects = { from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => Promise.reject(new Error('offline')); b.then = (_ok: unknown, bad: (e: unknown) => unknown) => Promise.reject(new Error('offline')).then(undefined, bad); return b; } };
    expect(await loadNameContext(rejects, 'u1', 'a1')).toBeNull();
  });
});

describe('App.tsx wiring pin: both settings entries load the name context for the signed-in coach and current academy', () => {
  const app = readFileSync('src/earlier/EarlierApp.tsx', 'utf8');
  it('every PersonaSettings is opened through PersonaSettingsGate with loadNameContext (Today entry)', () => {
    const today = app.match(/settings=\{[^]*?<PersonaSettingsGate loadNames=\{\(\) => loadNameContext\(supabase as never, auth\.session!\.user\.id, auth\.academy!\.id\)\}>\{names =>\s*<PersonaSettings [^>]*names=\{names\}/);
    expect(today).not.toBeNull();
  });
  it('the Settings entry (PersonaSettingsHost) loads the same context for the current academy', () => {
    expect(app).toMatch(/<PersonaSettingsHost [^]*?loadNames=\{async \(\) => auth\.academy \? loadNameContext\(supabase as never, auth\.session!\.user\.id, auth\.academy\.id\) : null\}/);
  });
  it('no PersonaSettings is rendered with a hand-made roster or outside the gate', () => {
    expect(app).not.toMatch(/<PersonaSettings [^>]*roster=/);
    const direct = [...app.matchAll(/<PersonaSettings\s/g)].map(m => app.slice(Math.max(0, m.index! - 300), m.index!));
    for (const before of direct) expect(before).toMatch(/PersonaSettingsGate/);
  });
});
