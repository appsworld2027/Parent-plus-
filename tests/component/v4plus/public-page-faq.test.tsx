// W3.2 (10.04, 10.09): FAQ chips mounted on the V4+ public page; the consent line names the coach on /c/<slug>. Fictional data only.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
const seen: Record<string, unknown>[] = [];
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../../src/visitors/VisitorForm', () => ({ VisitorForm: (p: Record<string, unknown>) => { seen.push(p); return <span data-testid="visitor-form" />; } }));
import { PublicViewV2 } from '../../../src/coachpage/PublicCoachPage';
import type { PublicPageV2 } from '../../../src/coachpage/pageV2';

const text = (h: string) => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const page: PublicPageV2 = { coach_name: 'Fictional Coach', activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '',
  experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [], photo_url: null, theme_key: null, pack: 'drawing', slug: 'fictional-clay', timings: [] };
const ref = { kind: 'slug' as const, ref: 'fictional-clay' };

describe('10.04 FAQ chips on /c/<slug>', () => {
  it('shows the default chips between About and the request, with the question box', () => {
    const t = text(renderToStaticMarkup(<PublicViewV2 state={{ page }} pageRef={ref} />));
    for (const x of ['What age group?', 'Seats available?', 'How do I join?', 'Ask about classes']) expect(t).toContain(x);
    expect(t.indexOf('What age group?')).toBeLessThan(t.indexOf('Express interest'));
  });
  it('the live preview shows the same chips', () => expect(text(renderToStaticMarkup(<PublicViewV2 state={{ page }} preview />))).toContain('What age group?'));
  it('an unavailable page shows no chips', () => expect(text(renderToStaticMarkup(<PublicViewV2 state={{ page: null }} pageRef={ref} />))).not.toContain('What age group?'));
});
describe('10.09 consent line names the coach on a slug page', () => {
  it('passes the published coach name to the request form', () => {
    seen.length = 0; renderToStaticMarkup(<PublicViewV2 state={{ page }} pageRef={ref} />);
    expect(seen.at(-1)).toMatchObject({ token: 'fictional-clay', coachName: 'Fictional Coach' });
  });
});
