// Module 22 brochure and welcome kit (BUILD-PLAN W3.6, lane L9): 9.05 brochure PDF (A4, 2 pages) from published page
// fields and APPROVED roadmap themes, with editable fields before export; 9.06 parent welcome kit (class times, what to
// bring, how classes run, how updates arrive in Parent Plus); 16.05 templates; 16.06 PDF made on the device in pure JS.
// Contract test: imports only src/creative/index.ts. Fictional data only.
import { describe, expect, it } from 'vitest';
import { ACCENTS, contrastRatio, themeFor, V4_THEME, type CoachTheme } from '../../src/identity';
import { brochurePdf, TEMPLATES, welcomeKitPdf, type PdfResult } from '../../src/creative';
import { publishedSnap } from './creative-fixtures';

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
    const r = okPdf(brochurePdf(publishedSnap({ roadmapThemes: ['Lines and shapes', 'Shading', 'Colour mixing', 'Still life'] }), V4_THEME));
    const s = checkStructure(r.pdf, 2);
    const text = shown(s);
    for (const t of ['Ananya Rao', 'Drawing', 'Indiranagar, Bengaluru', 'Ages 6\x9610', 'Mon, Wed, Fri \xB7 4:00 PM', 'Week 1 \xB7 Lines and shapes', 'Week 4 \xB7 Still life']) expect(text).toContain(t);
    expect(r.pages).toBe(2);
  });
  it('9.05 without approved roadmap themes it says the plan is shared after approval (never invents themes)', () => {
    const text = shown(latin1(okPdf(brochurePdf(publishedSnap({ roadmapThemes: undefined }), V4_THEME)).pdf));
    expect(text).toContain('Weekly themes are shared once the coach approves the plan.');
    expect(text).not.toMatch(/Week 1/);
  });
  it('9.05 fees appear only when the coach typed them; otherwise "Fees: ask the coach"; the rupee sign is written as Rs', () => {
    expect(shown(latin1(okPdf(brochurePdf(publishedSnap({ feeText: '₹1,500 a month' }), V4_THEME)).pdf))).toContain('Rs 1,500 a month');
    expect(shown(latin1(okPdf(brochurePdf(publishedSnap({ feeText: undefined }), V4_THEME)).pdf))).toContain('Fees: ask the coach');
  });
  it('9.05 editable fields (headline, intro, closing) are used when given and pass the same guard', () => {
    const r = okPdf(brochurePdf(publishedSnap(), V4_THEME, { learnerTokens: ['Riya'] }, { headline: 'Drawing that builds confidence', intro: 'Two terms of guided practice.', closing: 'See you in class.' }));
    const text = shown(latin1(r.pdf));
    for (const t of ['Drawing that builds confidence', 'Two terms of guided practice.', 'See you in class.']) expect(text).toContain(t);
    expect(brochurePdf(publishedSnap(), V4_THEME, { learnerTokens: ['Riya'] }, { intro: 'Riya won a prize' })).toEqual({ ok: false, reason: 'unsafe_text', field: 'intro' });
    expect(brochurePdf(publishedSnap(), V4_THEME, {}, { closing: 'WhatsApp 98450 12345' })).toEqual({ ok: false, reason: 'unsafe_text', field: 'closing' });
  });
  it('9.05 a draft or switched-off page gives not_published; a roadmap theme naming a learner fails closed', () => {
    expect(brochurePdf(publishedSnap({ status: 'draft' }), V4_THEME)).toEqual({ ok: false, reason: 'not_published' });
    expect(brochurePdf(null, V4_THEME)).toEqual({ ok: false, reason: 'not_published' });
    expect(brochurePdf(publishedSnap({ roadmapThemes: ['Riya’s portrait'] }), V4_THEME, { learnerTokens: ['Riya'] })).toEqual({ ok: false, reason: 'unsafe_text', field: 'roadmapThemes' });
  });
  it('9.05 text escapes PDF syntax so published text cannot break the file', () => {
    const r = okPdf(brochurePdf(publishedSnap({ about: 'Fun (and calm) \\ practice' }), V4_THEME));
    const s = checkStructure(r.pdf, 2);
    expect(shown(s)).toContain('Fun (and calm) \\ practice');
  });
  it('9.05 long text wraps inside the page margins and never runs past page 2', () => {
    const long = 'Small friendly batches where children learn to observe. '.repeat(40);
    const r = okPdf(brochurePdf(publishedSnap({ about: long, roadmapThemes: Array.from({ length: 12 }, (_, i) => `Theme ${i + 1}`) }), V4_THEME));
    checkStructure(r.pdf, 2);
    for (const t of r.texts) { expect(t.x).toBeGreaterThanOrEqual(40); expect(t.x + t.w).toBeLessThanOrEqual(595.28 - 40); expect(t.y).toBeGreaterThan(30); }
  });
});

describe('9.06 parent welcome kit', () => {
  it('9.06 one A4 page: class times, what to bring, how classes run, and that updates arrive privately in Parent Plus', () => {
    const r = okPdf(welcomeKitPdf(publishedSnap({ bring: 'A sketchbook, two pencils and an eraser', howClassesRun: ['Warm-up', 'Demo', 'Practice', 'Share'] }), V4_THEME));
    const text = shown(checkStructure(r.pdf, 1));
    for (const t of ['Welcome to Drawing with Ananya Rao', 'Class times', 'Mon, Wed, Fri \xB7 4:00 PM', 'What to bring', 'A sketchbook, two pencils and an eraser', 'How classes run', 'Warm-up \x97 Demo \x97 Practice \x97 Share', 'How you hear about your child', 'Updates arrive privately in Parent Plus after Ananya Rao reviews them.']) expect(text).toContain(t);
    expect(text).not.toMatch(/Rs |fee/i);
  });
  it('9.06 missing "what to bring" says the coach will share it (never invented)', () => {
    expect(shown(latin1(okPdf(welcomeKitPdf(publishedSnap({ bring: undefined }), V4_THEME)).pdf))).toContain('Your coach will tell you before the first class.');
  });
  it('9.06 unpublished page or unsafe text renders nothing', () => {
    expect(welcomeKitPdf(publishedSnap({ status: 'off' }), V4_THEME)).toEqual({ ok: false, reason: 'not_published' });
    expect(welcomeKitPdf(publishedSnap({ bring: 'call 98450 12345' }), V4_THEME)).toEqual({ ok: false, reason: 'unsafe_text', field: 'bring' });
  });
});

describe('16.05 / 16.06 PDF templates', () => {
  it('16.05 the template library lists the brochure (9.05) and the welcome kit (9.06) as A4 PDFs', () => {
    expect(TEMPLATES.find(t => t.kind === 'brochure')).toMatchObject({ id: '9.05', format: 'pdf', pages: 2 });
    expect(TEMPLATES.find(t => t.kind === 'kit')).toMatchObject({ id: '9.06', format: 'pdf', pages: 1 });
  });
  it('16.06 PDF text keeps >= 4.5:1 contrast for every coach theme, and output is deterministic', () => {
    for (const theme of themes) for (const r of [brochurePdf(publishedSnap({ roadmapThemes: ['Shading'] }), theme), welcomeKitPdf(publishedSnap(), theme)]) {
      const ok = okPdf(r);
      for (const t of ok.texts) expect(contrastRatio(t.fill, t.bg), `${theme.key} "${t.text}"`).toBeGreaterThanOrEqual(4.5);
    }
    expect(latin1(okPdf(brochurePdf(publishedSnap(), V4_THEME)).pdf)).toBe(latin1(okPdf(brochurePdf(publishedSnap(), V4_THEME)).pdf));
  });
});
