// W3.0 (8.12; MODULE-CONTRACTS 5.2 item 3), P126 review of #450 (LOW): the coach sees which published fields the roster re-check removed.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { CoachPageCard } from '../../src/coachpage/CoachPageCard';

const values = { activity: 'Clay modelling', about: 'Weekend clay classes, Ishaan style: slow and playful.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' };
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const card = (removed?: { field: string; reason: string }[]) =>
  renderToStaticMarkup(<CoachPageCard onOpenProfile={() => {}} initial={{ eligible: true, status: 'shared', token: 'a'.repeat(64), values, ...(removed ? { removed } : {}) }} />);

describe('"Removed from your page"', () => {
  it('lists each removed field by its label with the reason, and says parents no longer see it', () => {
    const html = card([{ field: 'about', reason: 'Do not name children on anything parents or the public see.' }]), t = text(html);
    expect(html).toContain('data-testid="coach-page-removed"');
    expect(t).toContain('Removed from your page');
    expect(t).toContain('About your classes: Do not name children on anything parents or the public see.');
    expect(t).toContain('Parents no longer see these. Edit them and save to share again.');
  });
  it('is absent when nothing was removed', () => {
    expect(card()).not.toContain('coach-page-removed'); expect(card([])).not.toContain('Removed from your page');
  });
});
