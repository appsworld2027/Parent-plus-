// L1 mount of P56's families ring on Today: counts only, honest loading/failure, tap opens the Families screen.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FamiliesRingView } from '../../src/today/FamiliesRing';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
const row = (id: string, status: 'connected' | 'invited' | 'not_invited', held = 0) => ({ student_id: id, student_name: `Kid ${id}`, status, link_id: null, request_id: null, held_count: held, oldest_held_expires_at: null });
describe('FamiliesRingView', () => {
  it('shows connected of total and the held line, and no child names', () => {
    const h = renderToStaticMarkup(<FamiliesRingView state={{ kind: 'ready', rows: [row('1', 'connected'), row('2', 'invited', 2)] }} onOpen={() => {}} />);
    expect(h).toContain('1/2'); expect(h).toContain('1 of 2 families connected'); expect(h).toContain('2 updates held for 1 family'); expect(h).not.toContain('Kid');
  });
  it('shows nothing when there are no children, and an honest message when it could not load (never 0/0)', () => {
    expect(renderToStaticMarkup(<FamiliesRingView state={{ kind: 'ready', rows: [] }} onOpen={() => {}} />)).toBe('');
    const h = renderToStaticMarkup(<FamiliesRingView state={{ kind: 'error' }} onOpen={() => {}} />);
    expect(h).toContain('Families could not load'); expect(h).not.toContain('0/0');
    expect(renderToStaticMarkup(<FamiliesRingView state={{ kind: 'loading' }} onOpen={() => {}} />)).toBe('');
  });
});
