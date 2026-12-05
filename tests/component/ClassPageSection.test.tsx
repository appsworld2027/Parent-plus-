// S-07 T10 (v4 classpage): the Class Page section of ListingScreen is "My Class Page", offers "Preview as a parent" and the prototype reason.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
import { ListingScreen } from '../../src/provider/ListingScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { CoachPageCard } from '../../src/coachpage/CoachPageCard';

const noop = () => {};
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const values = { activity: 'Clay modelling', about: 'Pinch pots and clay play for ages 4 to 7.', age_group: '4 to 7', area: 'Baner, Pune', price_note: 'Sample 1500 per month' };

describe('S-07 T10 My Class Page section', () => {
  it('opens straight to My Class Page with the sub line, the preview button and the reason (before the listing loads)', () => {
    const html = renderToStaticMarkup(<FeedbackProvider><ListingScreen onOpenProfile={noop} initialSection="page" /></FeedbackProvider>), t = text(html);
    expect(t).toContain('My Class Page');
    expect(t).toContain('Your own page for WhatsApp. It is not a public directory.');
    expect(html).toContain('aria-label="Preview as a parent"');
    expect(t).toContain('Sharing needs a checked profile (requirement 1.3-F2). You can preview now.');
    expect(t).toContain('Coach page for parents');
    expect(t).not.toContain('Loading your listing');
  });
  it('the default section is still the provider listing (no Class Page heading)', () => {
    const t = text(renderToStaticMarkup(<FeedbackProvider><ListingScreen onOpenProfile={noop} /></FeedbackProvider>));
    expect(t).toContain('Provider listing'); expect(t).not.toContain('My Class Page');
  });
  it('a preview request opens the parent preview of the saved values', () => {
    const t = text(renderToStaticMarkup(<CoachPageCard onOpenProfile={noop} previewRequest={1} initial={{ eligible: false, status: 'off', token: null, values }} />));
    expect(t).toContain('Preview only. Nothing is public.'); expect(t).toContain('Clay modelling');
  });
  it('without a preview request the preview stays closed', () => {
    const t = text(renderToStaticMarkup(<CoachPageCard onOpenProfile={noop} initial={{ eligible: false, status: 'off', token: null, values }} />));
    expect(t).not.toContain('Preview only. Nothing is public.');
  });
});
