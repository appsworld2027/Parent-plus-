// Browserless render of the quick start gate: it shows only for a brand-new coach (QS-01, QS-02, QS-06).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
import { GateBody } from '../../src/quickstart/GateBody';
const deps = { saveBatch: async () => {}, saveChild: async () => {}, saveClass: async () => {} };
const view = (state: any) => renderToStaticMarkup(<GateBody state={state} deps={deps} onReady={() => {}} />);
describe('QuickStartGate body', () => {
  it('QS-01 shows the form for a coach with no children and no batches', () => { expect(view({ kind: 'ready', students: 0, batches: 0 })).toContain('Start your first class'); });
  it('QS-02 shows nothing while loading, on a failed load, or when the coach already has a child or a batch', () => {
    for (const s of [{ kind: 'loading' }, { kind: 'failed' }, { kind: 'ready', students: 1, batches: 0 }, { kind: 'ready', students: 0, batches: 1 }]) expect(view(s)).toBe('');
  });
  it('QS-06 shows nothing once the quick start has finished', () => { expect(view({ kind: 'done' })).toBe(''); });
});
