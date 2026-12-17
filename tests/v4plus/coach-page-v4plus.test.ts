// W3.1 (8.02, 8.05, 8.06, 8.07, 8.09, 8.13, 10.12; D-V4P-03 slug, D-V4P-13 coach photo): page v2 rules on the client (src/coachpage/pageV2.ts).
// The server (supabase/candidates/202612141829_coach_page_v2_a.sql and _b.sql) decides; this mirror shows the coach the same field errors earlier.
// Fictional data only.
import { describe, expect, it } from 'vitest';
import { emptyV2, flattenV2, pageHead, pageSections, refFromPath, slugError, validatePageV2, type PublicPageV2 } from '../../src/coachpage/pageV2';
import { ROSTER } from './coachpage-cases';

const v2 = { ...emptyV2(), slug: 'fictional-clay', experience: 'Teaching clay since 2019', qualifications: 'BFA in sculpture', philosophy: 'Play first, skills follow.',
  teaching_modes: ['offline', 'home'] as const, programmes: [{ name: 'Clay basics', outcomes: ['Pinch pots', 'Coil shapes'] }], contact_channels: [] as const };

describe('D-V4P-03 / 8.02 readable slug', () => {
  it('accepts lower-case words joined by hyphens, 3 to 40 characters', () => {
    for (const s of ['fictional-clay', 'ananya-art-5', 'abc']) expect(slugError(s, ROSTER)).toBeNull();
  });
  it('refuses bad shapes: capitals, spaces, edge or double hyphens, too short or long, a 64-character token look', () => {
    for (const s of ['Fictional', 'fictional clay', '-clay', 'clay-', 'clay--art', 'ab', 'a'.repeat(41), 'a'.repeat(64), 'clay_art', 'cláy']) expect(slugError(s, ROSTER)).toMatch(/letters/);
  });
  it('refuses reserved words', () => { for (const s of ['admin', 'api', 'login', 'parent', 'settings', 'draft-preview', 'preview']) expect(slugError(s, ROSTER)).toMatch(/taken/); });
  it('P137 M2: fused, possessive and look-alike child names are refused (hyphens and apostrophes removed, 1/4/0/3/5/7 read as letters)', () => {
    for (const s of ['kabir2015', 'art-kabir2015', '2015kabir', 'riya7', 'meerajo-art', 'dsouza-art', 'meera-jo', 'kab1r', 'aar4v-clay', 'kabirs-pots', 'r1ya', 'k4b1r-art', 'meerajodsouza']) expect(slugError(s, ROSTER), s).toMatch(/children/);
  });
  it('P137 LOW: slugNamesLearner itself catches a name glued to digits (kabir2015, 2015kabir, riya7)', async () => {
    const { slugNamesLearner } = await import('../../src/coachpage/pageV2');
    for (const s of ['kabir2015', 'art-kabir2015', '2015kabir', 'riya7']) expect(slugNamesLearner(s, ROSTER), s).toBe(true);
    for (const s of ['art-2026', 'clay-for-kids', 'riyaz2015']) expect(slugNamesLearner(s, ROSTER), s).toBe(false);
  });
  it('P137 M2: a longer word that only contains a name passes', () => { for (const s of ['kabirdas-poems', 'riyaz-art', 'clay-for-kids', 'art-2026']) expect(slugError(s, ROSTER), s).toBeNull(); });
  it('refuses a child name, contact details and claims, read as words', () => {
    expect(slugError('kabir-clay', ROSTER)).toMatch(/children/);
    expect(slugError('riya-s-class', ROSTER)).toMatch(/children/);
    expect(slugError('clay-9876543210', ROSTER)).toMatch(/phone/);
    expect(slugError('insta-clay', ROSTER)).toMatch(/phone/);
    expect(slugError('best-clay-teacher', ROSTER)).toMatch(/ratings/);
  });
  it('an empty slug is allowed (the token link still works)', () => expect(slugError('', ROSTER)).toBeNull());
});

describe('8.05 / 8.06 / 8.09 / 10.12 page v2 fields', () => {
  it('a valid v2 page has no field errors', () => expect(validatePageV2(v2, ROSTER)).toEqual({}));
  it('flattens every public text: optional fields, programme names and each outcome', () => {
    expect(flattenV2(v2)).toEqual({ experience: 'Teaching clay since 2019', qualifications: 'BFA in sculpture', philosophy: 'Play first, skills follow.', slug: 'fictional clay',
      'programmes.0.name': 'Clay basics', 'programmes.0.outcomes.0': 'Pinch pots', 'programmes.0.outcomes.1': 'Coil shapes' });
  });
  it('a child name in an outcome is a field error on that outcome only', () => {
    const e = validatePageV2({ ...v2, programmes: [{ name: 'Clay basics', outcomes: ['Pinch pots', 'Kabir’s coil pot'] }] }, ROSTER);
    expect(Object.keys(e)).toEqual(['programmes.0.outcomes.1']); expect(e['programmes.0.outcomes.1']).toMatch(/children/);
  });
  it('claims, contact and address in experience or qualifications are refused', () => {
    expect(validatePageV2({ ...v2, experience: '25 students learn with me' }, ROSTER).experience).toMatch(/counts of students/);
    expect(validatePageV2({ ...v2, qualifications: 'Certified art teacher' }, ROSTER).qualifications).toBeTruthy();
    expect(validatePageV2({ ...v2, philosophy: 'Class near the big temple' }, ROSTER).philosophy).toMatch(/area or city/);
  });
  it('a phone number cut across two v2 fields is caught on both', () => {
    const e = validatePageV2({ ...v2, experience: 'Call 98765 for a chat', philosophy: 'then 43210 after six' }, ROSTER);
    expect(Object.keys(e).sort()).toEqual(['experience', 'philosophy']);
  });
  it('structure limits: lengths, at most 6 programmes and 5 outcomes, known teaching modes and channels only', () => {
    expect(validatePageV2({ ...v2, experience: 'x'.repeat(301) }, ROSTER).experience).toMatch(/300/);
    expect(validatePageV2({ ...v2, programmes: Array.from({ length: 7 }, () => ({ name: 'Clay', outcomes: [] })) }, ROSTER).programmes).toMatch(/6/);
    expect(validatePageV2({ ...v2, programmes: [{ name: 'Clay', outcomes: ['a', 'b', 'c', 'd', 'e', 'f'] }] }, ROSTER)['programmes.0.outcomes']).toMatch(/5/);
    expect(validatePageV2({ ...v2, programmes: [{ name: '', outcomes: [] }] }, ROSTER)['programmes.0.name']).toBeTruthy();
    expect(validatePageV2({ ...v2, teaching_modes: ['studio' as never] }, ROSTER).teaching_modes).toBeTruthy();
    expect(validatePageV2({ ...v2, contact_channels: ['email' as never] }, ROSTER).contact_channels).toBeTruthy();
  });
});

const page: PublicPageV2 = { coach_name: 'Fictional Coach', activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '',
  experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [], photo_url: null, theme_key: null, pack: 'general', slug: null, timings: [] };

describe('8.05 empty sections are hidden; 8.07 timings; 10.12 channels only when enabled', () => {
  it('a minimal page shows only the about section and the in-app request', () => expect(pageSections(page)).toEqual(['about', 'request']));
  it('each filled field adds its section in a fixed order', () => {
    expect(pageSections({ ...page, experience: 'Since 2019', teaching_modes: ['online'], programmes: [{ name: 'Clay basics', outcomes: [] }],
      timings: [{ label: 'Fictional Pots', day: 'Sat', time: '10:00', minutes: 60, seats: null }], contact_channels: ['whatsapp'] }))
      .toEqual(['about', 'experience', 'programmes', 'timings', 'mode', 'request', 'channels']);
  });
});

describe('D-V4P-03 / 8.14 link path and search engines', () => {
  it('reads a 64-character token or a slug from /c/<ref>', () => {
    expect(refFromPath('/c/' + 'a1'.repeat(32))).toEqual({ kind: 'token', ref: 'a1'.repeat(32) });
    expect(refFromPath('/c/fictional-clay')).toEqual({ kind: 'slug', ref: 'fictional-clay' });
    expect(refFromPath('/c/Fictional-Clay/')).toEqual({ kind: 'slug', ref: 'fictional-clay' });
    for (const p of ['/c/ab', '/c/../x', '/c/clay--art', '/parent', '/', '/c/' + 'a'.repeat(65)]) expect(refFromPath(p)).toBeNull();
  });
  it('a published page reached by its slug may be indexed, with an Open Graph title and activity', () => {
    const h = pageHead({ ...page, slug: 'fictional-clay', theme_key: 'mint' }, 'slug');
    expect(h.robots).toBe('index,follow'); expect(h.title).toBe('Fictional Coach · Clay modelling'); expect(h.og['og:title']).toBe(h.title); expect(h.og['og:description']).toMatch(/Fictional Area/);
    expect(JSON.stringify(h)).not.toMatch(/Kabir|9876/);
  });
  it('the unlisted token link, an unpublished page and a failed load are never indexed', () => {
    expect(pageHead(page, 'token').robots).toBe('noindex,nofollow');
    expect(pageHead(null, 'slug').robots).toBe('noindex,nofollow');
  });
});

describe('P137 LOW: server-side noindex for the unlisted token link', () => {
  it('vercel.json sends X-Robots-Tag noindex for /c/<64-character token>, and its pattern matches a token but not a slug', async () => {
    const { readFileSync } = await import('node:fs');
    const cfg = JSON.parse(readFileSync('vercel.json', 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
    const rule = cfg.headers.find(h => h.headers.some(x => x.key === 'X-Robots-Tag'));
    expect(rule?.headers.find(x => x.key === 'X-Robots-Tag')?.value).toMatch(/noindex/);
    const re = new RegExp(`^${rule!.source.replace(/:token\((.*)\)/, '($1)')}$`);
    expect(re.test('/c/' + 'ab'.repeat(32))).toBe(true); expect(re.test('/c/fictional-clay')).toBe(false);
  });
});

// 8.14 (P163): link preview image and card tags. Never the coach photo (a signed URL expires and a photo is the coach's face).
describe('8.14 og:image and link preview', () => {
  const page = { coach_name: 'Fictional Coach', activity: 'Clay modelling', about: 'x', age_group: '4 to 7', area: 'Fictional Area', price_note: '', experience: '', qualifications: '', philosophy: '',
    teaching_modes: [], programmes: [], contact_channels: [], photo_url: 'https://example.test/signed/x.jpg?token=abc', theme_key: null, pack: 'drawing', slug: 'fictional-clay', timings: [] } as unknown as PublicPageV2;
  it('adds an absolute og:image, its alt text, a large-image card and the page url when the origin is known', () => {
    const og = pageHead(page, 'slug', 'https://app.example.test').og;
    expect(og['og:image']).toBe('https://app.example.test/og-coach-page.png'); expect(og['og:image:alt']).toBeTruthy();
    expect(og['twitter:card']).toBe('summary_large_image'); expect(og['og:url']).toBe('https://app.example.test/c/fictional-clay');
  });
  it('never uses the coach photo or a signed URL, and a token page never puts its token in og:url', () => {
    const h = pageHead(page, 'token', 'https://app.example.test'); expect(JSON.stringify(h)).not.toMatch(/signed|token=abc|example\.test\/signed/);
    expect(h.og['og:url']).toBeUndefined(); expect(h.robots).toBe('noindex,nofollow');
  });
  it('without an origin (or an unavailable page) no image or url is claimed', () => {
    expect(pageHead(page, 'slug').og['og:image']).toBeUndefined(); expect(pageHead(null, 'slug', 'https://app.example.test').og).toEqual({});
  });
  it('the preview image file ships with the web export', async () => {
    const { statSync } = await import('node:fs'); expect(statSync('public/og-coach-page.png').size).toBeGreaterThan(1000);
  });
});
