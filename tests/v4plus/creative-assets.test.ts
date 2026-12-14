// Module 22 Creative & Asset Engine (BUILD-PLAN W3.5, lane L9): SVG templates rendered on the device from the PUBLISHED
// snapshot only (MODULE-CONTRACTS section 5.2; D-V4P-08), illustrations only (D-V4P-13), no child data, no member counts.
// Requirements: 9.01 visiting card, 9.02 WhatsApp DP (circle-safe), 9.03 group icon, 9.04 group welcome, 9.07 poster,
// 9.08 Status creative, 9.14 regeneration ("Update available"), 16.05 template library, 16.06 asset engine, 16.08 sync.
// Contract test: imports only src/creative/index.ts. Fictional data only.
import { describe, expect, it } from 'vitest';
import { ACCENTS, contrastRatio, themeFor, V4_THEME, type CoachTheme } from '../../src/identity';
import { ASSET_KINDS, IMAGE_TEMPLATES as TEMPLATES, isStale, renderAsset, type AssetKind, type RenderedAsset } from '../../src/creative';
import { CTX, publishedSnap } from './creative-fixtures';

const themes: CoachTheme[] = [V4_THEME, ...Object.keys(ACCENTS).map(k => themeFor({ themeKey: k as keyof typeof ACCENTS }))];
const ok = (kind: AssetKind, snap = publishedSnap(), theme = V4_THEME, ctx = CTX): RenderedAsset => {
  const r = renderAsset(kind, snap, theme, ctx);
  if (!r.ok) throw new Error(`render failed: ${JSON.stringify(r)}`);
  return r.asset;
};
const allText = (a: RenderedAsset) => a.texts.map(t => t.text).join(' ');

describe('16.05 template library and 16.06 asset engine', () => {
  it('16.05 lists every image (SVG) template with its size, label and requirement ID', () => {
    expect(TEMPLATES.map(t => t.kind)).toEqual(ASSET_KINDS);
    expect(TEMPLATES.find(t => t.kind === 'card')).toMatchObject({ width: 1050, height: 600, id: '9.01' });
    expect(TEMPLATES.find(t => t.kind === 'dp')).toMatchObject({ width: 640, height: 640, id: '9.02' });
    expect(TEMPLATES.find(t => t.kind === 'group')).toMatchObject({ width: 640, height: 640, id: '9.03' });
    expect(TEMPLATES.find(t => t.kind === 'status')).toMatchObject({ width: 1080, height: 1920, id: '9.08' });
    for (const t of TEMPLATES) expect(t.label.length).toBeGreaterThan(0);
  });
  it('16.06 renders every template to a well-formed SVG of the template size, with the source version stamped', () => {
    for (const t of TEMPLATES) {
      const a = ok(t.kind);
      expect(a.svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
      expect(a.svg).toContain(`viewBox="0 0 ${t.width} ${t.height}"`);
      expect(a).toMatchObject({ kind: t.kind, width: t.width, height: t.height, sourceVersion: 3 });
      expect(a.svg.match(/<text/g)?.length).toBe(a.texts.length);
    }
  });
  it('16.06 rendering is deterministic: same snapshot and theme give byte-identical SVG (idempotent per coach, kind, version)', () => {
    for (const k of ASSET_KINDS) expect(ok(k).svg).toBe(ok(k).svg);
  });
  it('16.06 D-V4P-13: illustrations only, never a photo or external image on any asset', () => {
    for (const k of ASSET_KINDS) { const s = ok(k).svg; expect(s).not.toMatch(/<image|href=|url\(/); }
  });
  it('16.06 escapes XML in coach text so a published field can never inject markup', () => {
    const a = ok('card', publishedSnap({ coachName: 'Ananya <b>& Co</b>' }));
    expect(a.svg).toContain('Ananya &lt;b&gt;&amp; Co&lt;/b&gt;');
    expect(a.svg).not.toContain('<b>');
  });
  it('16.06 text contrast on generated assets is >= 4.5:1 for every coach theme', () => {
    for (const theme of themes) for (const k of ASSET_KINDS) for (const t of ok(k, publishedSnap(), theme).texts) {
      expect(contrastRatio(t.fill, t.bg), `${theme.key} ${k} "${t.text}"`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('16.06 long published text is wrapped or shortened so it never runs off the asset', () => {
    const long = publishedSnap({ coachName: 'Ananya Rao Venkataraman Subramaniam Iyer', area: 'A very long neighbourhood name, Bengaluru North East Extension' });
    for (const k of ASSET_KINDS) { const a = ok(k, long); for (const t of a.texts) { expect(t.x).toBeGreaterThanOrEqual(0); expect(t.x + t.w).toBeLessThanOrEqual(a.width); } }
  });
});

describe('Privacy: the published snapshot only, no child data (MODULE-CONTRACTS 5.2, AGENTS.md A8)', () => {
  it('16.06 a draft, switched-off or missing page renders nothing (not_published) for every kind', () => {
    for (const k of ASSET_KINDS) {
      expect(renderAsset(k, publishedSnap({ status: 'draft' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'not_published' });
      expect(renderAsset(k, publishedSnap({ status: 'off' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'not_published' });
      expect(renderAsset(k, null, V4_THEME, CTX)).toEqual({ ok: false, reason: 'not_published' });
    }
  });
  it('16.06 fails closed when any public field names a learner on the roster (whole word, any case)', () => {
    const r = renderAsset('card', publishedSnap({ about: 'Ask Riya’s mother how much RIYA improved' }), V4_THEME, { ...CTX, learnerTokens: ['Riya'] });
    expect(r).toEqual({ ok: false, reason: 'unsafe_text', field: 'about' });
    // "Riyaz" is a different word: not blocked.
    expect(renderAsset('card', publishedSnap({ area: 'Riyaz Nagar' }), V4_THEME, { ...CTX, learnerTokens: ['Riya'] }).ok).toBe(true);
  });
  it('16.06 fails closed when a public field carries a phone number or contact detail', () => {
    expect(renderAsset('dp', publishedSnap({ about: 'Call 98450 12345 to join' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unsafe_text', field: 'about' });
    expect(renderAsset('poster', publishedSnap({ feeText: 'ananya@example.com' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unsafe_text', field: 'feeText' });
  });
  it('16.06 an empty coach name fails closed (nothing safe to show)', () => {
    expect(renderAsset('card', publishedSnap({ coachName: '  ' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'missing_name' });
  });
});

describe('9.01 visiting card', () => {
  it('9.01 shows name, activity, area and the published days and times, plus the page QR', () => {
    const a = ok('card'); const text = allText(a);
    for (const s of ['Ananya Rao', 'Drawing', 'Indiranagar, Bengaluru', 'Mon, Wed, Fri · 4:00 PM', 'Mon, Wed, Fri · 5:00 PM']) expect(text).toContain(s);
    expect(a.hasQr).toBe(true);
    expect(a.svg).toContain('data-qr="page"');
  });
  it('9.01 with no published timings the card says timings are to be confirmed (never invents times)', () => {
    expect(allText(ok('card', publishedSnap({ timings: [] })))).toContain('Timings to be confirmed');
  });
});

describe('9.02 WhatsApp profile picture (circle-safe)', () => {
  it('9.02 640×640 and every text box sits inside the central circle WhatsApp crops to', () => {
    for (const snap of [publishedSnap(), publishedSnap({ coachName: 'Ananyalakshmi Venkataramanasubramaniam Iyer', activity: 'Watercolour and sketching for beginners' })]) {
      const a = ok('dp', snap);
      expect([a.width, a.height]).toEqual([640, 640]);
      for (const t of a.texts) for (const [x, y] of [[t.x, t.y], [t.x + t.w, t.y], [t.x, t.y + t.h], [t.x + t.w, t.y + t.h]]) {
        expect(Math.hypot(x - 320, y - 320), `"${t.text}" corner ${x},${y}`).toBeLessThanOrEqual(320);
      }
    }
  });
});

describe('9.03 group icon', () => {
  it('9.03 shows the batch or academy name and never a member count', () => {
    const a = ok('group', publishedSnap({ groupName: 'Little Strokes' }));
    expect(allText(a)).toContain('Little Strokes');
    expect(allText(a)).not.toMatch(/\d+\s*(members?|students?|children|kids|learners?)/i);
    expect(allText(ok('group', publishedSnap({ groupName: undefined })))).toContain('Drawing');
  });
});

describe('9.04 group welcome image', () => {
  it('9.04 says welcome with the activity and coach, and never shows fees or promotion', () => {
    const a = ok('welcome', publishedSnap({ feeText: '₹1,500 a month' })); const text = allText(a);
    expect(text).toContain('Welcome');
    expect(text).toContain('Drawing with Ananya Rao');
    expect(a.svg).not.toMatch(/₹|1,500|fee|offer|discount|enrol|join now/i);
    expect(a.hasQr).toBe(false);
  });
});

describe('9.07 announcement poster', () => {
  it('9.07 shows fees only when the coach typed them on the published page', () => {
    expect(allText(ok('poster', publishedSnap({ feeText: '₹1,500 a month' })))).toContain('₹1,500 a month');
    const none = ok('poster', publishedSnap({ feeText: undefined }));
    expect(none.svg).not.toMatch(/₹|fee/i);
    expect(ok('poster').hasQr).toBe(true);
  });
});

describe('9.08 WhatsApp Status creative', () => {
  it('9.08 is 1080×1920 with activity, coach and the page QR', () => {
    const a = ok('status');
    expect([a.width, a.height]).toEqual([1080, 1920]);
    expect(allText(a)).toContain('Drawing');
    expect(allText(a)).toContain('Ananya Rao');
    expect(a.hasQr).toBe(true);
  });
});

describe('9.14 regeneration and 16.08 sync', () => {
  it('9.14 an asset made from an older published version shows "Update available" (isStale) and regenerating clears it', () => {
    const old = ok('card', publishedSnap({ version: 2 }));
    const now = publishedSnap({ version: 3, area: 'Koramangala, Bengaluru' });
    expect(isStale(old, now)).toBe(true);
    const fresh = ok('card', now);
    expect(isStale(fresh, now)).toBe(false);
    expect(allText(fresh)).toContain('Koramangala, Bengaluru');
  });
  it('16.08 an unpublished page makes every generated asset stale (fail closed: nothing current to share)', () => {
    expect(isStale(ok('card'), publishedSnap({ status: 'off' }))).toBe(true);
    expect(isStale(ok('card'), null)).toBe(true);
  });
  it('16.08 assets read the live published timings: a timing change in the snapshot is reflected on regeneration', () => {
    const a = ok('card', publishedSnap({ version: 4, timings: ['Sat · 10:00 AM'] }));
    expect(allText(a)).toContain('Sat · 10:00 AM');
    expect(allText(a)).not.toContain('4:00 PM');
  });
});

describe('QA #463 M2: the QR and assets only carry the published page address', () => {
  it('9.09 a URL that is not https://<app origin>/c/<token> renders nothing (fail closed) for every kind', () => {
    const bad = ['https://evil.example/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e', 'https://coachplus.in/c/draft-preview?x=1', 'javascript:alert(1)', 'tel:9845012345',
      'https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e?ref=9845012345', 'https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e#x', 'http://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e',
      'https://user:pw@coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e', 'https://coachplus.in/admin/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e', 'https://coachplus.in/c/', 'https://coachplus.in/c/a/b', 'https://coachplus.in.evil.example/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e'];
    for (const url of bad) for (const k of ASSET_KINDS) expect(renderAsset(k, publishedSnap({ url }), V4_THEME, CTX), url).toEqual({ ok: false, reason: 'unsafe_link' });
  });
  it('9.09 without the app origin nothing renders (fail closed)', () => {
    expect(renderAsset('card', publishedSnap(), V4_THEME, { ...CTX, pageOrigin: '' })).toEqual({ ok: false, reason: 'unsafe_link' });
  });
});

describe('QA #463 M1 (part): the roster is required', () => {
  it('16.06 missing learner list fails closed (no_roster), an empty list means a coach without learners', () => {
    expect(renderAsset('card', publishedSnap(), V4_THEME, { pageOrigin: CTX.pageOrigin } as never)).toEqual({ ok: false, reason: 'no_roster' });
    expect(renderAsset('card', publishedSnap(), V4_THEME, undefined as never)).toEqual({ ok: false, reason: 'no_roster' });
    expect(renderAsset('card', publishedSnap(), V4_THEME, CTX).ok).toBe(true);
  });
});

describe('QA #463 M1: one shared validator (src/coachpage, #450) on every printed string', () => {
  const card = (over: Parameters<typeof publishedSnap>[0], roster: string[] = ['Aarav Sharma']) => renderAsset('card', publishedSnap(over), V4_THEME, { ...CTX, learnerTokens: roster });
  it('16.06 lookalike, accented, zero-width and full-width spellings of a learner name are caught', () => {
    for (const about of ['Аarav drew a tiger', 'Áarav drew a tiger', 'Aa​rav drew a tiger', 'Ａａｒａｖ drew a tiger', 'A.A.R.A.V drew a tiger', 'Sharma’s sketch'])
      expect(card({ about }), about).toEqual({ ok: false, reason: 'unsafe_text', field: 'about' });
  });
  it('16.06 street addresses, flat names and PIN codes in the area fail closed', () => {
    for (const area of ['Sector 21', 'Lotus Apartments', '5th Cross, HSR', 'Indiranagar 560038'])
      expect(card({ area }), area).toEqual({ ok: false, reason: 'unsafe_text', field: 'area' });
  });
  it('16.06 claims and counts of students fail closed (about, group name)', () => {
    expect(card({ about: 'Top rated drawing coach' })).toEqual({ ok: false, reason: 'unsafe_text', field: 'about' });
    expect(card({ about: 'Trusted by 200+ happy students' })).toEqual({ ok: false, reason: 'unsafe_text', field: 'about' });
    expect(card({ groupName: 'Little Strokes · 25 students' })).toEqual({ ok: false, reason: 'unsafe_text', field: 'groupName' });
    expect(card({ groupName: 'Little Strokes, five kids' })).toEqual({ ok: false, reason: 'unsafe_text', field: 'groupName' });
    expect(card({ groupName: 'Little Strokes 4 PM' }).ok).toBe(true);
  });
  it('16.06 a phone number split across two fields is caught', () => {
    const r = card({ area: 'Indiranagar 98450', about: 'Ring 12345 for details' });
    expect(r.ok).toBe(false);
  });
  it('16.06 ordinary published text still renders (no false alarm on timings, ages, fees)', () => {
    expect(card({}).ok).toBe(true);
    expect(renderAsset('poster', publishedSnap({ feeText: '₹1,500 a month' }), V4_THEME, { ...CTX, learnerTokens: ['Aarav Sharma'] }).ok).toBe(true);
  });
});

describe('QA #467 M2 carried to 9.04: the group welcome image never shows fees', () => {
  it('9.04 fee wording in the printed activity or name fails closed for the welcome image only', () => {
    expect(renderAsset('welcome', publishedSnap({ activity: 'Drawing · Rs 500/month' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unsafe_text', field: 'activity' });
    expect(renderAsset('welcome', publishedSnap({ coachName: 'Ananya Rao ₹500' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unsafe_text', field: 'coachName' });
    expect(renderAsset('poster', publishedSnap({ feeText: 'Rs 500 a month' }), V4_THEME, CTX).ok).toBe(true);
  });
});
