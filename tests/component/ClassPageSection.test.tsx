// S-07 T10 (v4 classpage): the Class Page section of ListingScreen is "My Class Page", offers "Preview as a parent" and the prototype reason.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
import { ListingScreen } from '../../src/provider/ListingScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { CoachPageCard } from '../../src/coachpage/CoachPageCard';

const noop = () => {};
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const values = { activity: 'Clay modelling', about: 'Pinch pots and clay play for ages 4 to 7.', age_group: '4 to 7', area: 'Baner, Pune', price_note: 'Sample 1500 per month' };

describe('QA-DEF-2406 Class Page copy follows verification and sharing', () => {
  const card = (eligible: boolean, status: 'off' | 'shared') => text(renderToStaticMarkup(<CoachPageCard onOpenProfile={noop} initial={{ eligible, status, token: status === 'shared' ? 'a'.repeat(64) : null, values }} />));
  it('FB16-S2-05 a coach who is not verified sees no verification reason and no requirement id', () => {
    const t = card(false, 'off'); expect(t).not.toContain('Sharing needs a checked profile'); expect(t).not.toContain('Get verified'); expect(t).not.toContain('1.3-F2'); expect(t).toContain('Off until you share it.');
  });
  it('a verified coach whose page is shared sees no verification banner and no "Off until" line', () => {
    const t = card(true, 'shared'); expect(t).toContain('Shared by link'); expect(t).not.toContain('Sharing needs a checked profile'); expect(t).not.toContain('Off until you share it.');
    expect(t).toContain('Parents who get your link see only what is below.');
  });
  it('a verified coach not yet sharing sees "Off until you share it." and no verification banner', () => {
    const t = card(true, 'off'); expect(t).toContain('Off until you share it.'); expect(t).not.toContain('Sharing needs a checked profile');
  });
});
describe('S-07 T10 My Class Page section', () => {
  beforeEach(() => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off'; }); // V4 section: pinned through the kill switch
  it('opens straight to My Class Page with the sub line, the preview button and the reason (before the listing loads)', () => {
    const html = renderToStaticMarkup(<FeedbackProvider><ListingScreen onOpenProfile={noop} initialSection="page" /></FeedbackProvider>), t = text(html);
    expect(t).toContain('My Class Page');
    expect(t).toContain('Your own page for WhatsApp. It is not a public directory.');
    expect(html).toContain('aria-label="Preview as a parent"');
    expect(t).not.toContain('1.3-F2'); // QA-DEF-2406: no requirement id in coach copy; the reason now sits on the card, only when not verified
    expect(t).toContain('Coach page for parents');
    expect(t).not.toContain('Loading your listing');
  });
  it('FB16-B3: the separate provider listing is merged away; the default section is My Class Page with no way back to a listing', () => {
    const html = renderToStaticMarkup(<FeedbackProvider><ListingScreen onOpenProfile={noop} /></FeedbackProvider>), t = text(html);
    expect(t).toContain('My Class Page'); expect(t).not.toContain('Provider listing'); expect(html).not.toContain('Back to listing');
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
