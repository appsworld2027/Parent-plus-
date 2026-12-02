// @vitest-environment happy-dom
// DEF-A2 in the real card: it reads the server path, and never says parents see nothing when they do (TP-60..64).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
import { TeachingPathCard } from '../../src/teachingpath/TeachingPathCard';
import { approvePath, emptyPath, saveDraft } from '../../src/teachingpath/path';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const stages = (n: string) => [{ name: n, when: 'x', acts: ['a'], signs: ['s'] }];
const mem = (init: Record<string, string> = {}) => { const m = { ...init }; return { m, kv: { getItem: async (k: string) => m[k] ?? null, setItem: async (k: string, v: string) => { m[k] = v; }, removeItem: async (k: string) => { delete m[k]; } } }; };
const rpcClient = (rows: unknown[] | null) => ({ rpc: async (name: string) => name === 'get_coach_teaching_path' ? (rows ? { data: rows, error: null } : { data: null, error: { message: 'down' } }) : { data: null, error: { message: 'no' } } });
const mount = async (p: any) => { await act(async () => { root.render(<TeachingPathCard academy="a" batch="b" {...p} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const row = (n: string) => ({ version: 2, stages: stages(n), approved_at: '2026-11-30T10:00:00Z' });
describe('TeachingPathCard reads the server path', () => {
  it('TP-60 an empty device shows the server path and says parents can see it', async () => {
    const { m, kv } = mem(); await mount({ storage: kv, client: rpcClient([row('Server stage')]) });
    expect(text()).toContain('Server stage'); expect(text()).toContain('Parents of children in this batch can see version 2'); expect(text()).not.toContain('Parents do not see it yet');
    expect(JSON.parse(m['teachingpath:v1:a:b']).versions[0].shared).toBe(true);
  });
  it('TP-61 nothing on the server and nothing on the device keeps the honest "not yet" wording', async () => {
    await mount({ storage: mem().kv, client: rpcClient([]) }); expect(text()).toContain('Parents do not see it yet');
  });
  it('TP-62 a server that cannot be reached does not claim parents see nothing', async () => {
    await mount({ storage: mem().kv, client: rpcClient(null) }); expect(text()).not.toContain('Parents do not see it yet'); expect(text()).toContain('could not check');
  });
  it('TP-63 a different server version is reported and the device version stays', async () => {
    const p = approvePath(saveDraft(emptyPath('b'), stages('Mine'), 't'), new Date('2026-11-29T00:00:00Z')); const { kv } = mem({ 'teachingpath:v1:a:b': JSON.stringify(p) });
    await mount({ storage: kv, client: rpcClient([row('Elsewhere')]) });
    expect(text()).toContain('Mine'); expect(text()).not.toContain('Parents do not see it yet'); expect(text()).toContain('not on this device');
  });
  it('TP-64 the same stages already on the device are marked shared', async () => {
    const p = approvePath(saveDraft(emptyPath('b'), stages('Same'), 't'), new Date('2026-11-29T00:00:00Z')); const { kv } = mem({ 'teachingpath:v1:a:b': JSON.stringify(p) });
    await mount({ storage: kv, client: rpcClient([row('Same')]) }); expect(text()).toContain('Parents of children in this batch can see version 1'); expect(text()).not.toContain('Share with parents');
  });
});
