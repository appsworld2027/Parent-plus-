// Module 22 brochure and welcome kit (BUILD-PLAN W3.6, lane L9): 9.05 brochure PDF (A4, 2 pages) from published page
// fields and APPROVED roadmap themes, with editable fields before export; 9.06 parent welcome kit (class times, what to
// bring, how classes run, how updates arrive in Parent Plus); 16.05 templates; 16.06 PDF made on the device in pure JS.
// Contract test: imports only src/creative/index.ts. Fictional data only.
import { describe, expect, it } from 'vitest';
import { ACCENTS, contrastRatio, themeFor, V4_THEME, type CoachTheme } from '../../src/identity';
import { brochurePdf, encodePng, preparePhoto, renderAsset, TEMPLATES, textWidthPt, welcomeKitPdf, withoutNamed, type CoachPhoto, type PdfResult } from '../../src/creative';
import { CTX, has, jpegWithExif, jpegWithOrientation, publishedSnap } from './creative-fixtures';

const themes: CoachTheme[] = [V4_THEME, ...Object.keys(ACCENTS).map(k => themeFor({ themeKey: k as keyof typeof ACCENTS }))];
const latin1 = (b: Uint8Array) => Array.from(b, c => String.fromCharCode(c)).join('');
const okPdf = (r: PdfResult) => { if (!r.ok) throw new Error(JSON.stringify(r)); return r; };
// Every string drawn with Tj, unescaped.
const shown = (pdf: string) => [...pdf.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map(m => m[1].replace(/\\([\\()])/g, '$1')).join('\n');

function checkStructure(bytes: Uint8Array, pages: number) {
  const s = latin1(bytes);
  expect(s.startsWith('%PDF-1.4')).toBe(true);
  expect(s.trimEnd().endsWith('%%EOF')).toBe(true);
  expect(s).toContain(`/Count ${pages}`);
  expect(s.match(/\/Type \/Page\b/g)?.length).toBe(pages);
  expect(s).toContain('/MediaBox [0 0 595.28 841.89]'); // A4 in points
  // xref: every listed offset points at "<n> 0 obj", and startxref points at "xref".
  const start = Number(s.match(/startxref\s+(\d+)/)![1]);
  expect(s.slice(start, start + 4)).toBe('xref');
  const entries = [...s.slice(start).matchAll(/^(\d{10}) 00000 n ?$/gm)].map(m => Number(m[1]));
  expect(entries.length).toBeGreaterThan(0);
  entries.forEach((off, i) => expect(s.slice(off, off + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`));
  // Every stream /Length matches its bytes.
  for (const m of s.matchAll(/\/Length (\d+) >>\nstream\n/g)) expect(s.slice(m.index! + m[0].length + Number(m[1]), m.index! + m[0].length + Number(m[1]) + 10)).toBe('\nendstream');
  return s;
}

describe('9.05 programme brochure PDF', () => {
  it('9.05 is a valid A4 PDF of exactly 2 pages with name, activity, area, ages, timings and the approved weekly themes', () => {
    const r = okPdf(brochurePdf(publishedSnap({ roadmapThemes: ['Lines and shapes', 'Shading', 'Colour mixing', 'Still life'] }), V4_THEME, CTX));
    const s = checkStructure(r.pdf, 2);
    const text = shown(s);
    for (const t of ['Ananya Rao', 'Drawing', 'Indiranagar, Bengaluru', 'Ages 6\x9610', 'Mon, Wed, Fri \xB7 4:00 PM', 'Week 1 \xB7 Lines and shapes', 'Week 4 \xB7 Still life']) expect(text).toContain(t);
    expect(r.pages).toBe(2);
  });
  it('holds what the V6 brochure shows: what the child will gain, and at a glance (QA-DEF-13576)', () => {
    const gains = ['Fine motor skills', 'Colour sense', 'Creative thinking', 'Confidence'], r = okPdf(brochurePdf(publishedSnap({ gains, glance: 'Ages 5 to 12 · 3 days a week · 60 minutes' }), V4_THEME, CTX)), text = shown(checkStructure(r.pdf, 2));
    for (const t of ['What your child will gain', ...gains, 'At a glance', 'Ages 5 to 12 \xB7 3 days a week \xB7 60 minutes']) expect(text).toContain(t);
    expect(shown(latin1(okPdf(brochurePdf(publishedSnap(), V4_THEME, CTX)).pdf))).not.toContain('What your child will gain'); // the earlier studio has neither
    expect(brochurePdf(publishedSnap({ glance: 'Call 98765 43210' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unsafe_text', field: 'glance' });
  });
  it('a library line that holds the name of a child of the coach is left out, and the file is still made (review P267)', () => {
    const r = okPdf(brochurePdf(withoutNamed(publishedSnap({ about: 'Rhythm, steps and stories.', gains: ['Rhythm', 'Balance'] }), ['Rhythm']), V4_THEME, { ...CTX, learnerTokens: ['Rhythm'] })), text = shown(latin1(r.pdf)); expect(text).toContain('Balance'); for (const t of ['Rhythm', 'About the classes']) expect(text).not.toContain(t);
    const plain = publishedSnap({ gains: ['Balance'] }); expect(withoutNamed(plain, ['Riya'])).toEqual(plain);
    expect(brochurePdf(withoutNamed(publishedSnap({ area: 'Near Riya' }), ['Riya']), V4_THEME, { ...CTX, learnerTokens: ['Riya'] })).toMatchObject({ ok: false, field: 'area' }); // what the coach wrote is still refused
  });
  it('"at a glance" is the app\'s own line too: a child called Min stops no brochure', () => {
    const glance = 'Ages 5 to 12 · 3 days a week · 60 min', named = withoutNamed(publishedSnap({ glance }), ['Min Jun']); expect(named.glance).toBe(''); expect(shown(latin1(okPdf(brochurePdf(named, V4_THEME, { ...CTX, learnerTokens: ['Min Jun'] })).pdf))).not.toContain('At a glance'); expect(withoutNamed(publishedSnap({ glance }), ['Riya']).glance).toBe(glance);
  });
  it('a long class name goes on on a second line, never cut', () => { const long = 'Advanced weekend batch for children nine to twelve who already know the basics and want more', r = okPdf(brochurePdf(publishedSnap({ timings: [`Sat · 10 AM · ${long}`] }), V4_THEME, CTX)); expect(r.texts.map(t => t.text).join(' ')).toContain(long); });
  it('every class time is in it, the days of one class together; a long week goes on on another page and no line leaves the paper (QA-DEF-13576)', () => {
    const nine = ['Mon', 'Wed', 'Fri'].flatMap(d => ['4 PM · Beginners', '5 PM · Juniors', '6:30 PM · Seniors · advanced'].map(x => `${d} · ${x}`)), text = shown(checkStructure(okPdf(brochurePdf(publishedSnap({ timings: nine }), V4_THEME, CTX)).pdf, 2));
    for (const t of ['Mon, Wed, Fri \xB7 4 PM \xB7 Beginners', 'Mon, Wed, Fri \xB7 5 PM \xB7 Juniors', 'Mon, Wed, Fri \xB7 6:30 PM \xB7 Seniors \xB7 advanced']) expect(text).toContain(t);
    const many = Array.from({ length: 60 }, (_, i) => `${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i % 7]} · ${i % 12 || 12}:${String(i).padStart(2, '0')} PM · Group ${String.fromCharCode(65 + (i % 26))}`), r = okPdf(brochurePdf(publishedSnap({ timings: many, about: 'A calm class with a clear plan for each week. '.repeat(20), gains: ['Focus'], glance: 'Ages 5 to 12' }), V4_THEME, CTX));
    checkStructure(r.pdf, r.pages); expect(r.pages).toBeGreaterThan(2); const all = r.texts.map(t => t.text).join('\n'); for (const x of many) expect(all).toContain(x.replaceAll('·', '\xB7')); for (const t of r.texts) expect(t.y + t.h, t.text).toBeLessThanOrEqual(842 - 20);
  });
  it('9.05 without approved roadmap themes it says the plan is shared after approval (never invents themes)', () => {
    const text = shown(latin1(okPdf(brochurePdf(publishedSnap({ roadmapThemes: undefined }), V4_THEME, CTX)).pdf));
    expect(text).toContain('Weekly themes are shared once the coach approves the plan.');
    expect(text).not.toMatch(/Week 1/);
  });
  it('9.05 fees appear only when the coach typed them; otherwise "Fees: ask the coach"; the rupee sign is written as Rs', () => {
    expect(shown(latin1(okPdf(brochurePdf(publishedSnap({ feeText: '₹1,500 a month' }), V4_THEME, CTX)).pdf))).toContain('Rs 1,500 a month');
    expect(shown(latin1(okPdf(brochurePdf(publishedSnap({ feeText: undefined }), V4_THEME, CTX)).pdf))).toContain('Fees: ask the coach');
  });
  it('9.05 editable fields (headline, intro, closing) are used when given and pass the same guard', () => {
    const r = okPdf(brochurePdf(publishedSnap(), V4_THEME, { ...CTX, learnerTokens: ['Riya'] }, { headline: 'Drawing that builds confidence', intro: 'Two terms of guided practice.', closing: 'See you in class.' }));
    const text = shown(latin1(r.pdf));
    for (const t of ['Drawing that builds confidence', 'Two terms of guided practice.', 'See you in class.']) expect(text).toContain(t);
    expect(brochurePdf(publishedSnap(), V4_THEME, { ...CTX, learnerTokens: ['Riya'] }, { intro: 'Riya won a prize' })).toEqual({ ok: false, reason: 'unsafe_text', field: 'intro' });
    expect(brochurePdf(publishedSnap(), V4_THEME, CTX, { closing: 'WhatsApp 98450 12345' })).toEqual({ ok: false, reason: 'unsafe_text', field: 'closing' });
  });
  it('9.05 a draft or switched-off page gives not_published; a roadmap theme naming a learner fails closed', () => {
    expect(brochurePdf(publishedSnap({ status: 'draft' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'not_published' });
    expect(brochurePdf(null, V4_THEME, CTX)).toEqual({ ok: false, reason: 'not_published' });
    expect(brochurePdf(publishedSnap({ roadmapThemes: ['Riya’s portrait'] }), V4_THEME, { ...CTX, learnerTokens: ['Riya'] })).toEqual({ ok: false, reason: 'unsafe_text', field: 'roadmapThemes' });
  });
  it('9.05 text escapes PDF syntax so published text cannot break the file', () => {
    const r = okPdf(brochurePdf(publishedSnap({ about: 'Fun (and calm) \\ practice' }), V4_THEME, CTX));
    const s = checkStructure(r.pdf, 2);
    expect(shown(s)).toContain('Fun (and calm) \\ practice');
  });
  it('9.05 long text wraps inside the page margins and never runs past page 2', () => {
    const long = 'Small friendly batches where children learn to observe. '.repeat(40);
    const r = okPdf(brochurePdf(publishedSnap({ about: long, roadmapThemes: Array.from({ length: 12 }, (_, i) => `Theme ${i + 1}`) }), V4_THEME, CTX));
    checkStructure(r.pdf, 2);
    for (const t of r.texts) { expect(t.x).toBeGreaterThanOrEqual(40); expect(t.x + t.w).toBeLessThanOrEqual(595.28 - 40); expect(t.y).toBeGreaterThan(30); }
  });
});

describe('9.06 parent welcome kit', () => {
  it('9.06 one A4 page: class times, what to bring, how classes run, and that updates arrive privately in Parent Plus', () => {
    const r = okPdf(welcomeKitPdf(publishedSnap({ bring: 'A sketchbook, two pencils and an eraser', howClassesRun: ['Warm-up', 'Demo', 'Practice', 'Share'] }), V4_THEME, CTX));
    const text = shown(checkStructure(r.pdf, 1));
    for (const t of ['Welcome to Drawing with Ananya Rao', 'Class times', 'Mon, Wed, Fri \xB7 4:00 PM', 'What to bring', 'A sketchbook, two pencils and an eraser', 'How classes run', 'Warm-up \x97 Demo \x97 Practice \x97 Share', 'How you hear about your child', 'Updates arrive privately in Parent Plus after Ananya Rao reviews them.']) expect(text).toContain(t);
    expect(text).not.toMatch(/Rs |fee/i);
  });
  it('9.06 missing "what to bring" says the coach will share it (never invented)', () => {
    expect(shown(latin1(okPdf(welcomeKitPdf(publishedSnap({ bring: undefined }), V4_THEME, CTX)).pdf))).toContain('Your coach will tell you before the first class.');
  });
  it('9.06 unpublished page or unsafe text renders nothing', () => {
    expect(welcomeKitPdf(publishedSnap({ status: 'off' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'not_published' });
    expect(welcomeKitPdf(publishedSnap({ bring: 'call 98450 12345' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unsafe_text', field: 'bring' });
  });
});

describe('16.05 / 16.06 PDF templates', () => {
  it('16.05 the template library lists the brochure (9.05) and the welcome kit (9.06) as A4 PDFs', () => {
    expect(TEMPLATES.find(t => t.kind === 'brochure')).toMatchObject({ id: '9.05', format: 'pdf', pages: 2 });
    expect(TEMPLATES.find(t => t.kind === 'kit')).toMatchObject({ id: '9.06', format: 'pdf', pages: 1 });
  });
  it('16.06 PDF text keeps >= 4.5:1 contrast for every coach theme, and output is deterministic', () => {
    for (const theme of themes) for (const r of [brochurePdf(publishedSnap({ roadmapThemes: ['Shading'] }), theme, CTX), welcomeKitPdf(publishedSnap(), theme, CTX)]) {
      const ok = okPdf(r);
      for (const t of ok.texts) expect(contrastRatio(t.fill, t.bg), `${theme.key} "${t.text}"`).toBeGreaterThanOrEqual(4.5);
    }
    expect(latin1(okPdf(brochurePdf(publishedSnap(), V4_THEME, CTX)).pdf)).toBe(latin1(okPdf(brochurePdf(publishedSnap(), V4_THEME, CTX)).pdf));
  });
});

// Published Helvetica AFM advance widths (1/1000 em) for the glyphs the overflow tests use.
const AFM: Record<string, [number, number]> = { A: [667, 722], B: [667, 722], ' ': [278, 278], H: [722, 722], e: [556, 556], l: [222, 278], o: [556, 611] };
// Every Tj line: x from Td, font size and boldness from Tf, text from the string.
const lines = (pdf: string) => [...pdf.matchAll(/BT \/F(1|2) ([\d.]+) Tf [\d. ]+ rg ([\d.]+) [\d.]+ Td \(((?:\\.|[^\\)])*)\) Tj ET/g)]
  .map(m => ({ bold: m[1] === '2', size: Number(m[2]), x: Number(m[3]), text: m[4].replace(/\\([\\()])/g, '$1') }));

describe('QA #467 M1: text stays inside the A4 margins (real Helvetica widths)', () => {
  it('16.06 textWidthPt uses the Helvetica AFM widths (regular and bold)', () => {
    expect(textWidthPt('Hello', 10, false)).toBeCloseTo(22.78, 2); // H722 e556 l222 l222 o556
    expect(textWidthPt('Hello', 10, true)).toBeCloseTo(24.45, 2);  // H722 e556 l278 l278 o611
    expect(textWidthPt('AAAA', 24, true)).toBeCloseTo(4 * 722 * 24 / 1000, 2);
  });
  it('9.05 a 500-letter headline and a 60-letter closing never run past the right margin', () => {
    const r = okPdf(brochurePdf(publishedSnap(), V4_THEME, CTX, { headline: 'A'.repeat(500), closing: 'B'.repeat(60), intro: 'AAAAAAAAAA '.repeat(60) }));
    const s = latin1(r.pdf);
    for (const l of lines(s)) if (/^[AB …\x85]+$/.test(l.text)) {
      const w = [...l.text].reduce((t, ch) => t + (AFM[ch]?.[l.bold ? 1 : 0] ?? 1000) * l.size / 1000, 0);
      expect(l.x + w, `"${l.text.slice(0, 20)}…" at ${l.size}pt`).toBeLessThanOrEqual(595.28 - 40 + 0.01);
    }
  });
});

describe('QA #467 M2: the welcome kit never shows fees', () => {
  it('9.06 a published fee is not printed in the kit', () => {
    const text = shown(latin1(okPdf(welcomeKitPdf(publishedSnap({ feeText: '₹1,500 a month' }), V4_THEME, CTX)).pdf));
    expect(text).not.toMatch(/Rs |1,500|fee/i);
  });
  it('9.06 fee wording typed into what-to-bring or class stages fails closed on that field', () => {
    expect(welcomeKitPdf(publishedSnap({ bring: 'Sketchbook and ₹1500 for the month' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unsafe_text', field: 'bring' });
    expect(welcomeKitPdf(publishedSnap({ bring: 'Fees due on the 5th' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unsafe_text', field: 'bring' });
    expect(welcomeKitPdf(publishedSnap({ howClassesRun: ['Warm-up', 'Pay monthly fees', 'Practice'] }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unsafe_text', field: 'howClassesRun' });
  });
});

describe('QA #467 LOW', () => {
  it('16.06 text outside WinAnsi (Hindi) is refused (reason unprintable), so no "?" row and no raw bytes reach a PDF', () => {
    expect(welcomeKitPdf(publishedSnap({ bring: 'स्केचबुक' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unprintable', field: 'bring' });
    const s = latin1(okPdf(welcomeKitPdf(publishedSnap(), V4_THEME, CTX)).pdf);
    expect([...s].every(c => c.charCodeAt(0) < 256)).toBe(true);
  });
  it('9.09 the brochure QR refuses any address but the page (javascript:, other hosts)', () => {
    for (const url of ['javascript:alert(1)', 'https://evil.example/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e'])
      expect(brochurePdf(publishedSnap({ url }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unsafe_link' });
  });
  it('16.06 an unknown or malformed theme fails closed for images and PDFs', () => {
    const bad = [{ ...V4_THEME, accent: 'red' }, { ...V4_THEME, base: '#12' }, { key: 'v4' } as unknown as CoachTheme, null as unknown as CoachTheme];
    for (const t of bad) {
      expect(renderAsset('card', publishedSnap(), t, CTX)).toEqual({ ok: false, reason: 'bad_theme' });
      expect(brochurePdf(publishedSnap(), t, CTX)).toEqual({ ok: false, reason: 'bad_theme' });
      expect(welcomeKitPdf(publishedSnap(), t, CTX)).toEqual({ ok: false, reason: 'bad_theme' });
    }
  });
});

describe('QA #467 M2 (round 2): no fee wording anywhere in the welcome kit', () => {
  const FEES = ['500/month', '500 /mo', '500 rupees', '1500 a month', '५०० रुपये', 'रु ५००', 'Rs 500', '₹500', 'INR 500', 'Fees on the 5th', '500 per class'];
  const FIELDS = ['coachName', 'activity', 'area', 'timings', 'bring', 'howClassesRun'] as const;
  it('9.06 every printed field refuses every fee format (field named)', () => {
    for (const fee of FEES) for (const f of FIELDS) {
      const over = f === 'timings' ? { timings: [`Mon 4 PM · ${fee}`] } : f === 'howClassesRun' ? { howClassesRun: ['Warm-up', `Practice · ${fee}`] } : { [f]: `Drawing · ${fee}` };
      expect(welcomeKitPdf(publishedSnap(over), V4_THEME, CTX), `${f}: ${fee}`).toEqual({ ok: false, reason: 'unsafe_text', field: f });
    }
  });
  it('9.06 ordinary times, ages and amounts of materials still pass', () => {
    expect(welcomeKitPdf(publishedSnap({ timings: ['Mon, Wed, Fri · 4:00 PM', 'Sat · 10:30 AM'], bring: 'A sketchbook, 2 pencils and an eraser', howClassesRun: ['Warm-up 5 min', 'Practice'] }), V4_THEME, CTX).ok).toBe(true);
  });
});

describe('D-V4P-13 the coach photo in the brochure (9.05)', () => {
  const photoOf = (bytes: Uint8Array, noChildren = true): CoachPhoto => { const r = preparePhoto(bytes); if (!r.ok) throw new Error('prepare'); return { ...r.photo, noChildren }; };
  it('9.05 a confirmed JPEG photo is embedded on page 1 as a JPEG image, without EXIF, and the file stays valid', () => {
    const r = okPdf(brochurePdf(publishedSnap({ photo: photoOf(jpegWithExif()) }), V4_THEME, CTX));
    const s = checkStructure(r.pdf, 2);
    expect(s).toMatch(/\/Type \/XObject \/Subtype \/Image \/Width 160 \/Height 120 \/ColorSpace \/DeviceRGB \/BitsPerComponent 8 \/Filter \/DCTDecode/);
    expect(s).toMatch(/\/XObject << \/Im1 \d+ 0 R >>/);
    expect(s).toMatch(/\/Im1 Do/);
    for (const x of ['Exif', 'GPS', 'PhoneCo', 'secret']) expect(has(r.pdf, x), x).toBe(false);
  });
  it('9.05 a PNG or WebP photo leaves the brochure on illustrations (JPEG only in PDFs for now)', () => {
    const png = encodePng(2, 2, new Uint8Array(16).fill(200));
    const s = latin1(okPdf(brochurePdf(publishedSnap({ photo: photoOf(png) }), V4_THEME, CTX)).pdf);
    expect(s).not.toMatch(/\/Subtype \/Image/);
  });
  it('9.05 / 9.06 without the "no children in this photo" confirmation nothing is made; the kit never shows a photo', () => {
    expect(brochurePdf(publishedSnap({ photo: photoOf(jpegWithExif(), false) }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'photo_unconfirmed' });
    const kit = latin1(okPdf(welcomeKitPdf(publishedSnap({ photo: photoOf(jpegWithExif()) }), V4_THEME, CTX)).pdf);
    expect(kit).not.toMatch(/\/Subtype \/Image/);
  });
});

describe('QA #467 LOW follow-up: more fee formats, fewer false alarms in the welcome kit', () => {
  it('9.06 "500 rs", "500/महीना", "500 for a month", "500 bucks per class" fail closed', () => {
    for (const fee of ['500 rs', '500/महीना', '500 for a month', '500 bucks per class', '500 rs/month'])
      expect(welcomeKitPdf(publishedSnap({ bring: `Sketchbook · ${fee}` }), V4_THEME, CTX), fee).toEqual({ ok: false, reason: 'unsafe_text', field: 'bring' });
  });
  it('9.06 ordinary words are not fees: "Pay attention to safety", "Charge your tablet", "Monthly recital"', () => {
    const r = welcomeKitPdf(publishedSnap({ bring: 'Charge your tablet the night before', howClassesRun: ['Pay attention to safety', 'Practice', 'Monthly recital'] }), V4_THEME, CTX);
    expect(r.ok).toBe(true);
  });
});

describe('QA #489 M2 in the brochure: a phone portrait is drawn upright', () => {
  it('9.05 orientation 6 is drawn rotated 90° clockwise (PDF y-up matrix 0 -1 1 0), orientation 1 without a turn', () => {
    const p6 = preparePhoto(jpegWithOrientation(6)); if (!p6.ok) throw new Error('p6');
    const s6 = latin1(okPdf(brochurePdf(publishedSnap({ photo: { ...p6.photo, noChildren: true } }), V4_THEME, CTX)).pdf);
    expect(s6).toMatch(/ 0 -1 1 0 0 0 cm /);
    expect(has(okPdf(brochurePdf(publishedSnap({ photo: { ...p6.photo, noChildren: true } }), V4_THEME, CTX)).pdf, 'PhoneCo')).toBe(false);
    const p1 = preparePhoto(jpegWithExif()); if (!p1.ok) throw new Error('p1');
    const s1 = latin1(okPdf(brochurePdf(publishedSnap({ photo: { ...p1.photo, noChildren: true } }), V4_THEME, CTX)).pdf);
    expect(s1).not.toMatch(/ 0 -1 1 0 0 0 cm /);
  });
});

describe('16.06 Hindi and other letters the PDF fonts cannot print: fail closed, never a row of "?" for parents', () => {
  it('a published field with Devanagari letters refuses the brochure and the kit with reason unprintable and the field name', () => {
    const snap = publishedSnap({ about: 'बच्चों के लिए चित्रकला' });
    expect(brochurePdf(snap, V4_THEME, CTX)).toEqual({ ok: false, reason: 'unprintable', field: 'about' });
    expect(welcomeKitPdf(snap, V4_THEME, CTX).ok).toBe(true); // the kit does not print the About text
    expect(welcomeKitPdf(publishedSnap({ area: 'बेंगलुरु' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unprintable', field: 'area' });
  });
  it('an edited brochure line with such letters is refused by its own field name', () => {
    expect(brochurePdf(publishedSnap(), V4_THEME, CTX, { headline: 'चित्रकला कक्षा' })).toEqual({ ok: false, reason: 'unprintable', field: 'headline' });
  });
  it('what the fonts can print still works: accents, rupee sign, curly quotes, dashes, a plain question mark', () => {
    okPdf(brochurePdf(publishedSnap({ about: 'Café classes – ₹ fee “fun”: ready?' }), V4_THEME, CTX));
  });
});
