// W3.2 (8.03, 8.05, 8.08, 8.14, 10.01, 10.02, 10.03, 10.12, 2.09): the V4+ public coaching page, rendered browserless. Fictional data only.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StyleSheet } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
import { PublicViewV2, headForLoad, headMetaEntries, publicRefFromPath, refClient } from '../../../src/coachpage/PublicCoachPage';
import type { PublicPageV2 } from '../../../src/coachpage/pageV2';
import { ACCENTS } from '../../../src/identity';
import { ActivityArt, Avatar, avatarArt, avatarPropFor } from '../../../src/identity/avatars';
// react-native-web writes colours as rgba(r,g,b,1.00).
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},1.00)`; };

const text = (h: string) => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const base: PublicPageV2 = { coach_name: 'Fictional Coach', activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '',
  experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [], photo_url: null, theme_key: null, pack: 'drawing', slug: null, timings: [] };
const full: PublicPageV2 = { ...base, theme_key: 'mint', experience: 'Teaching clay since 2019', qualifications: 'BFA in sculpture', philosophy: 'Play first, skills follow.',
  teaching_modes: ['offline', 'home'], programmes: [{ name: 'Clay basics', outcomes: ['Pinch pots', 'Coil shapes'] }], contact_channels: ['whatsapp'],
  timings: [{ label: 'Fictional Pots', day: 'Sat', time: '10:00', minutes: 60, seats: null }, { label: 'Class group', day: 'Sun', time: '17:30', minutes: 45, seats: 2 }] };
const render = (p: PublicPageV2 | null) => renderToStaticMarkup(<PublicViewV2 state={{ page: p }} pageRef={{ kind: "slug", ref: "fictional-clay" }} />);

describe('W3.2 public page v2', () => {
  it('10.01 / 8.05 a minimal page shows the coach, activity, about and the request; empty sections are hidden', () => {
    const t = text(render(base));
    for (const x of ['Fictional Coach', 'Clay modelling', 'Weekend clay classes', 'Age group: 4 to 7', 'Area: Fictional Area', 'Express interest']) expect(t).toContain(x);
    for (const x of ['About the coach', 'Programmes', 'Class times', 'How I teach', 'Also reachable by']) expect(t).not.toContain(x);
  });
  it('8.05 / 10.02 / 10.03 / 8.09 a full page shows experience, programmes with outcomes, live class times and teaching mode', () => {
    const t = text(render(full));
    for (const x of ['About the coach', 'Teaching clay since 2019', 'BFA in sculpture', 'Play first, skills follow.', 'Programmes', 'Clay basics', 'Pinch pots', 'Coil shapes',
      'Class times', 'Fictional Pots', 'Sat 10:00 · 60 min', 'Sun 17:30 · 45 min', 'How I teach', 'Classes at my place', 'Home tutoring']) expect(t).toContain(x);
  });
  it('8.07 seats appear only when the coach entered them; never a child count', () => {
    const t = text(render(full)); expect(t).toContain('2 seats open'); expect((t.match(/seats open/g) ?? []).length).toBe(1); expect(t).not.toMatch(/students|enrolled|children in/i);
  });
  it('10.12 extra contact channels show only when enabled, and never a number or handle', () => {
    expect(text(render(full))).toContain('Also reachable by: WhatsApp'); expect(text(render(base))).not.toContain('WhatsApp');
    expect(render(full)).not.toMatch(/wa\.me|tel:/); expect(text(render(full))).not.toMatch(/\d{10}/); // visible text only: drawing sizes are not contact details
  });
  it('8.03 / 2.09 the page uses the coach theme accent (one source: persona theme); no theme → the V4 look', () => {
    expect(render(full)).toContain(rgb(ACCENTS.mint)); expect(render(base)).not.toContain(rgb(ACCENTS.mint));
  });
  it('2.09 (P162) no declared theme → the same pack accent Today shows (drawing peach), never a different look on the page; unknown pack → V4', () => {
    expect(render(base)).toContain(rgb(ACCENTS.peach));
    expect(render({ ...base, pack: 'gymnastics' })).toContain(rgb(ACCENTS.mint));
    expect(render({ ...base, pack: 'not-a-pack' })).not.toContain(rgb(ACCENTS.peach));
  });
  it('8.08 illustration by default; the coach photo only when published (D-V4P-13)', () => {
    expect(render(base)).toContain('data-testid="page-illustration"'); expect(render(base)).not.toContain('data-testid="coach-photo"');
    const h = render({ ...base, photo_url: 'https://example.test/coach-photos/x.jpg' }); expect(h).toContain('data-testid="coach-photo"'); expect(h).not.toContain('data-testid="page-illustration"');
  });
  it('8.14 mobile first paint: no fixed width above a 360px phone and one scrolling column', () => {
    const h = render({ ...full, photo_url: 'https://example.test/x.jpg' }); const widths = [...h.matchAll(/(?:^|[;" ])width:(\d+(?:\.\d+)?)px/g)].map(m => Number(m[1]));
    expect(Math.max(0, ...widths)).toBeLessThanOrEqual(320); expect(h).not.toMatch(/width:(3[2-9]\d|[4-9]\d\d|\d{4,})px/);
    expect(h).not.toMatch(/min-width:\s*(3[6-9]\d|[4-9]\d\d)px/);
  });
  it('8.14 (QA-11) mobile width, resolved from the real stylesheet: react-native-web writes widths as r-width-* classes, so read the rules of the classes this render uses', () => {
    const widthsUsed = (h: string) => {
      const css = (StyleSheet as unknown as { getSheet: () => { textContent: string } }).getSheet().textContent, used = new Set([...h.matchAll(/\br-width-[a-z0-9]+/g)].map(m => m[0])), out: number[] = [];
      for (const cls of used) for (const m of css.matchAll(new RegExp('\\.' + cls + '\\{(?:[^}]*;)?width:(\\d+(?:\\.\\d+)?)px', 'g'))) out.push(Number(m[1]));
      return out;
    };
    const withPhoto = render({ ...full, photo_url: 'https://example.test/coach-photos/x.jpg' });
    expect(withPhoto).toContain('data-testid="coach-photo"');
    const widths = widthsUsed(withPhoto);
    expect(widths.length).toBeGreaterThan(0);                // not vacuous: the photo's own fixed width is really found in the sheet
    expect(Math.max(...widths)).toBeLessThanOrEqual(320);
    expect(widths).toContain(96);                            // the avatar-sized photo itself
  });
  it('8.14 (QA) loaded head: the app passes the page origin, so og:image, og:url and twitter:card are set; twitter tags are written as name, the rest as property', () => {
    vi.stubGlobal('location', { origin: 'https://parentplus.example.test' });
    try {
      const head = headForLoad({ ...base, slug: 'little-strokes' } as PublicPageV2, 'slug');
      expect(head.og['og:image']).toBe('https://parentplus.example.test/og-coach-page.png'); expect(head.og['og:url']).toBe('https://parentplus.example.test/c/little-strokes');
      expect(head.og['twitter:card']).toBe('summary_large_image');
      const entries = headMetaEntries(head);
      expect(entries).toContainEqual(['name', 'twitter:card', 'summary_large_image']); expect(entries).toContainEqual(['property', 'og:image', 'https://parentplus.example.test/og-coach-page.png']);
      expect(entries.filter(([a, k]) => k.startsWith('twitter:') && a !== 'name')).toEqual([]); expect(entries.filter(([a, k]) => k.startsWith('og:') && a !== 'property')).toEqual([]);
      expect(headForLoad(null, 'slug').og).toEqual({});
    } finally { vi.unstubAllGlobals(); }
  });
  it('8.03 without a photo the page shows the pack illustration (real art, not a text label) and a neutral avatar in the theme accent', () => {
    const h = render({ ...base, pack: 'drawing', theme_key: 'mint' });
    expect(h).toContain('data-testid="page-illustration"'); expect(h).toContain('<svg'); expect(h).toContain('data-testid="page-avatar"');
    expect(h).toContain(rgb(ACCENTS.mint)); expect(h).not.toContain('>drawing<');
    const other = render({ ...base, pack: 'phonetics', theme_key: 'mint' });
    expect(other).not.toBe(h); expect(other).toContain('<svg');
  });
  it('8.03 the avatar is exactly the neutral avatar (QA-7: not plain, not female or male), with real drawing layers', () => {
    const h = render({ ...base, pack: 'drawing', theme_key: 'mint' }), prop = avatarPropFor('drawing', undefined), accent = ACCENTS.mint;
    const neutral = renderToStaticMarkup(<Avatar style="neutral" prop={prop} accent={accent} size={64} />);
    expect(neutral).toContain('<svg'); expect((neutral.match(/<(circle|rect|path)/g) ?? []).length).toBeGreaterThan(3);
    expect(h).toContain(neutral);                                                         // the page draws this very output
    expect(h).toContain(`aria-label="${avatarArt({ style: 'neutral', prop, accent }).label}"`);
    for (const other of ['female', 'male']) expect(h).not.toContain(renderToStaticMarkup(<Avatar style={other} prop={prop} accent={accent} size={64} />));
  });
  it('8.03 (QA 8.03) the page-illustration element itself holds the ActivityArt output (the avatar svg alone must not satisfy it)', () => {
    const h = render({ ...base, pack: 'drawing', theme_key: 'mint' }), prop = avatarPropFor('drawing', undefined);
    const art = renderToStaticMarkup(<ActivityArt prop={prop} accent={ACCENTS.mint} size={128} />);
    const inner = h.split('data-testid="page-illustration"')[1].split('data-testid="page-avatar"')[0];
    expect(art).toContain('<svg'); expect(inner).toContain(art);
    expect(renderToStaticMarkup(<ActivityArt prop={avatarPropFor('phonetics', undefined)} accent={ACCENTS.mint} size={128} />)).not.toBe(art);
  });
  it('8.03 an unknown pack falls back to the general illustration, never a blank card', () => {
    const h = render({ ...base, pack: 'not-a-pack' }); expect(h).toContain('<svg'); expect(h).toContain('data-testid="page-illustration"');
  });
  it('8.03 with the coach photo the avatar and illustration are replaced (one picture only)', () => {
    const h = render({ ...base, photo_url: 'https://example.test/x.jpg' }); expect(h).not.toContain('data-testid="page-avatar"'); expect(h).not.toContain('<svg');
  });
  it('an unavailable page gives one plain message', () => expect(text(render(null))).toContain('This page is not available'));
  it('D-V4P-03 the route serves a token always and a slug only with the flag on', () => {
    expect(publicRefFromPath('/c/' + 'b'.repeat(64), 'off')).toEqual({ kind: 'token', ref: 'b'.repeat(64) });
    expect(publicRefFromPath('/c/fictional-clay', 'off')).toBeNull();
    expect(publicRefFromPath('/c/fictional-clay', 'on')).toEqual({ kind: 'slug', ref: 'fictional-clay' });
    expect(publicRefFromPath('/parent', 'on')).toBeNull();
  });
  it('P137 LOW: the request form calls the by-ref functions with the slug, never a token', async () => {
    const calls: [string, unknown][] = [];
    const c = refClient({ rpc: async (name: string, args?: Record<string, unknown>) => { calls.push([name, args]); return { data: [], error: null }; } });
    await c.rpc('get_shared_page_batches', { p_token: 'fictional-clay' });
    await c.rpc('submit_visitor_request', { p_token: 'fictional-clay', child_in: 'Fictional Child', phone_in: '9876543210', note_in: '' });
    await c.rpc('submit_visitor_request_v2', { p_token: 'fictional-clay', batch_in: 'b', kind_in: 'trial', child_in: 'c', age_in: 6, parent_in: 'p', phone_in: '9876543210', note_in: '' });
    expect(calls.map(x => x[0])).toEqual(['get_page_batches_by_ref', 'submit_visitor_request_by_ref', 'submit_visitor_request_v2_by_ref']);
    for (const [, a] of calls) { expect(a).toHaveProperty('p_ref', 'fictional-clay'); expect(a).not.toHaveProperty('p_token'); }
  });
});

// 10.14 (P163): the guest page counts one view per opened page, by ref (never the token).
import { vi as vi2 } from 'vitest';
describe('10.14 public page view counting', () => {
  it('recordViewOnce sends one view per ref per page load and swallows failures', async () => {
    const { recordViewOnce } = await import('../../../src/coachpage/PublicCoachPage');
    const rpc = vi2.fn(async () => ({ data: null, error: null })); const c = { rpc } as never;
    await recordViewOnce(c, { kind: 'slug', ref: 'fictional-clay-view' }); await recordViewOnce(c, { kind: 'slug', ref: 'fictional-clay-view' });
    expect(rpc).toHaveBeenCalledTimes(1); expect(rpc).toHaveBeenCalledWith('record_page_event_by_ref', { p_ref: 'fictional-clay-view', p_kind: 'view', p_question: null });
    await expect(recordViewOnce({ rpc: async () => { throw new Error('offline'); } } as never, { kind: 'slug', ref: 'other-ref-view' })).resolves.toBeUndefined();
  });
});
