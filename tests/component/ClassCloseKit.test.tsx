// Browserless render of the one-minute class close kit (static first render; interaction is covered by e2e/class-share.spec.ts).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
import { ClassCloseKit } from '../../src/classshare/ClassCloseKit';
const base = { academy: { id: 'a', name: 'Fictional Art Studio', timezone: 'Asia/Kolkata' }, session: { id: 's', batch_id: 'b' }, className: 'Fictional Clay Class', date: '2026-12-05',
  roster: [{ id: 'r', name: 'Fictional Ria' }], marks: { r: 'present' } as const };
const html = (extra = {}) => renderToStaticMarkup(<ClassCloseKit {...base} {...extra} />);
describe('ClassCloseKit first render', () => {
  it('CS-C1 shows the heading, update box, a disabled preview and no preview/share before any text', () => {
    const h = html(); expect(h).toContain('One-minute class close'); expect(h).toContain('aria-label="Class update text"');
    expect(h).not.toContain('update-preview'); expect(h).not.toContain('Share on WhatsApp');
  });
  it('CS-C2 never prints a child name before the coach adds one, and offers no attendance control', () => {
    const h = html(); expect(h).not.toContain('Fictional Ria'); expect(h).not.toMatch(/Mark all present|Save attendance/);
  });
  it('CS-C3 with no one present it says so (no children to notice)', () => {
    expect(html({ marks: { r: 'absent' } })).toContain('No one to notice today');
  });
});
