import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { LOOK, PICTURES, SPECIALISATIONS, createLibrary, linkPicture, loadThemeCopy, parseRelease } from '../src/library';
import { resolveLook } from '../src/library/look';

const make = async (subject: string, saved = {}, release: any = null) => createLibrary({ subject, subjectName: 'Drawing', saved, themeCopy: await loadThemeCopy(subject), release });

describe('content library: words', () => {
  it('every theme and tone gives exactly one line per slot, and V6 words are the default', async () => {
    for (const t of LOOK.themes) for (const tone of ['playful', 'friendly', 'professional']) {
      const lib = await make(t.subject, { theme: t.id, tone });
      for (const slot of ['page.headline', 'page.about', 'roadmap.title', 'poster.headline'] as const) {
        const line = lib.themeText(slot, { name: 'Ananya' });
        expect(line, `${t.id} ${tone} ${slot}`).toBeTruthy(); expect(line).not.toMatch(/[{}]/);
      }
    }
    expect((await make('drawing')).themeText('page.headline')).toBe('Little strokes, big imagination.');
    expect((await make('drawing')).themeText('roadmap.title')).toBe('Creativity awaits');
    expect((await make('drawing')).toneText('today.greeting', { name: 'Ananya' })).toBe('Hi Ananya 👋');
    expect((await make('drawing', { tone: 'professional' })).toneText('today.greeting', { name: 'Ananya' })).toBe('Welcome, Coach Ananya');
  });
  it('a published line changes one theme and one tone only', async () => {
    const release = parseRelease({ version: 2, copy: { 'theme|page.headline|drawing.studio-peach|playful': 'New words for {subject}.' } });
    expect((await make('drawing', {}, release)).themeText('page.headline')).toBe('New words for Drawing.');
    expect((await make('drawing', { tone: 'friendly' }, release)).themeText('page.headline')).toBe('Drawing classes children look forward to.');
    expect((await make('drawing', { theme: 'drawing.ink-night' }, release)).themeText('page.headline')).toBe('Bold lines. Brave ideas.');
  });
  it('a bad release never blanks a screen', async () => {
    for (const bad of [null, 5, {}, { version: 0, copy: {} }, { version: 1, copy: [] }]) expect(parseRelease(bad)).toBeNull();
    const odd = parseRelease({ version: 3, copy: { 'app|a': ' ', 'app|b': 5, 'x|c': 'y', '__proto__|a': 'z', 'app|d': 'x'.repeat(401), 'app|blank': '{name} !', 'app|unseen': '\u200b', 'app|hindi': 'नमस्ते', 'app|ok': 'Fine' } })!;
    expect(Object.keys(odd.copy)).toEqual(['app|hindi', 'app|ok']);
    expect((await make('drawing', {}, odd)).themeText('page.headline')).toBe('Little strokes, big imagination.');
  });
  it('words that were loaded once are there at once for the next screen; nothing is there before', async () => {
    vi.resetModules(); const { loadThemeCopy, themeCopyNow } = await import('../src/library');
    expect(themeCopyNow('football')).toBeUndefined(); const set = await loadThemeCopy('football'); expect(themeCopyNow('football')).toBe(set);
    await loadThemeCopy('dance'); expect(themeCopyNow('dance')).toBeUndefined();
  });
  it('a subject V6 does not draw yet uses the shared words with its own name', async () => {
    const lib = createLibrary({ subject: 'dance', subjectName: 'Dance', themeCopy: await loadThemeCopy('dance') });
    expect(lib.themeText('poster.headline')).toBe('Come and try dance!');
    expect(await loadThemeCopy('constructor')).toEqual(await loadThemeCopy('dance'));
  });
});

describe('content library: looks and pictures', () => {
  it('unknown, free-text or wrong-subject choices fall back to the subject default', () => {
    expect([undefined, 'S', 'M', 'L'].map(textSize => resolveLook(LOOK, 'drawing', { textSize }).textScale)).toEqual([1, 1, 1, 1]); // one text size since V6.5 (V6-R-72), also for a coach who had chosen another
    const r = resolveLook(LOOK, 'football', { theme: 'drawing.ink-night', palette: '#ff0000', avatar: 'my face', tone: 'my own tone', font: 'Comic', textSize: 'XXL' });
    expect([r.theme.id, r.palette.id, r.avatar, r.tone, r.font.id, r.textScale]).toEqual(['football.pitch-purple', 'football.lime', 'f1', 'playful', 'rounded', 1]);
  });
  it('the same choices always give the same look', () => { const s = { theme: 'gymnastics.night-court', palette: 'gymnastics.coral' }; expect(resolveLook(LOOK, 'gymnastics', s)).toEqual(resolveLook(LOOK, 'gymnastics', s)); });
  it('the character follows subject and gender; no gender or no drawing gives none', async () => {
    for (const s of ['drawing', 'phonetics', 'gymnastics', 'football', 'dance', 'music', 'arts', 'skating', 'martial_arts', 'cricket']) {
      const lib = createLibrary({ subject: s, subjectName: s });
      for (const [g, word] of [['F', 'female'], ['M', 'male'], ['female', 'female']]) for (const kind of ['character', 'scene'] as const) expect(lib.character(g, kind)?.id).toBe(`${kind}/${s}-${word}`);
      expect(lib.character(null)).toBeNull();
    }
    expect(createLibrary({ subject: 'general', subjectName: 'My subject' }).character('F')).toBeNull();
    const lib = await make('drawing');
    expect(lib.picture('week/drawing-1', 100)).toMatch(/^\/library\/week-drawing-1\.[0-9a-f]{10}\.svg$/); expect(lib.picture('nope', 10)).toBeNull();
  });
  it('every subject a coach can choose has a woman and a man, in every shape (founder, 27 Dec 2026)', async () => {
    const { V6_MAIN_SUBJECTS, V6_OTHER_SUBJECTS } = await import('../src/onboarding/v6Subjects');
    for (const code of [...V6_MAIN_SUBJECTS, ...V6_OTHER_SUBJECTS.map(x => x.code), 'handwriting', 'tuition']) for (const g of ['F', 'M']) { const lib = createLibrary({ subject: code, subjectName: code });
      for (const kind of ['character', 'scene'] as const) expect(lib.character(g, kind)?.status, `${code} ${g} ${kind}`).toBe('ready'); expect(linkPicture({ subject: code, gender: g }), `${code} ${g} link`).toMatch(/^\/library\/link-/); }
  });
  it('every avatar has its picture, and women, men and neutral people have several each', () => {
    for (const a of LOOK.avatars) expect(PICTURES.find(p => p.id === `avatar/${a.id}`)?.files.map(f => f.width), a.id).toEqual([128, 320, 560]); // the last is for the pictures a coach shares
    for (const [k, n] of [['f', 7], ['m', 7], ['n', 4]] as const) expect(LOOK.avatars.filter(a => a.id.startsWith(k)).length).toBe(n);
    expect(new Set(LOOK.avatars.map(a => a.name)).size).toBe(LOOK.avatars.length);
  });
  it('no picture is listed twice', () => { const all = PICTURES.flatMap(p => p.files.map(f => f.path)); expect(new Set(all).size).toBe(all.length); });
});

describe('content library: boundaries and guard', () => {
  it('the service has no screen, database or network code', () => {
    for (const f of readdirSync('src/library').filter(f => f.endsWith('.ts'))) expect(readFileSync(join('src/library', f), 'utf8'), f).not.toMatch(/from 'react|supabase|fetch\(|Date\.now|Math\.random/);
  });
  const guard = (change?: (root: string) => void) => { const root = mkdtempSync(join(tmpdir(), 'lib-')); cpSync('src/library', join(root, 'src/library'), { recursive: true }); for (const f of ['src/ui/v6', 'src/auth/AccountForm.tsx', 'src/onboarding/Welcome.tsx']) cpSync(f, join(root, f), { recursive: true }); for (const d of ['public/library', 'public/admin']) cpSync(d, join(root, d), { recursive: true }); change?.(root);
    const r = spawnSync('node', ['scripts/check-library.mjs', '--root', root], { encoding: 'utf8' }); rmSync(root, { recursive: true, force: true }); return r; };
  const edit = (file: string, a: string, b: string) => (root: string) => { const p = join(root, 'src/library/data', file), t = readFileSync(p, 'utf8'); expect(t).toContain(a); writeFileSync(p, t.replace(a, b)); };
  it('passes as committed', () => expect(guard().status).toBe(0));
  it('stops a promise', () => expect(guard(edit('copy/themes/drawing.en.json', 'Every colour tells a story.', 'The best art class.')).stderr).toContain('makes a promise'));
  it('stops a line that is too long', () => expect(guard(edit('copy/themes/drawing.en.json', 'Creativity awaits', 'Creativity awaits every single child this month')).stderr).toContain('at most 30'));
  it('stops an Admin list that no longer matches the wording', () => expect(guard(edit('copy/app.en.json', 'Record Feedback', 'Record feedback')).stderr).toContain('copy-seed.json is out of date'));
  const screen = (a: string, b: string) => (root: string) => { const p = join(root, 'src/auth/AccountForm.tsx'), t = readFileSync(p, 'utf8'); expect(t).toContain(a); writeFileSync(p, t.replace(a, b)); };
  it.each([
    ['plain words between tags', "{lib.text('auth.or')}</T>", 'or else</T>', 'or else'],
    ['one side of a choice', "lib.text('auth.please-wait')", "'Hold on…'", 'Hold on…'],
    ['words for a screen reader', "accessibilityLabel={lib.text('common.back')}", 'accessibilityLabel="Go back"', 'Go back'],
    ['words with a value in them', "title={lib.text('common.parent')}", 'title={`Parent ${p.mode}`}', 'Parent'],
  ])('stops words written inside a V6 screen (V6-R-41): %s', (_, a, b, said) => { const r = guard(screen(a, b)); expect(r.status).toBe(1); expect(r.stderr).toContain(`AccountForm.tsx`); expect(r.stderr).toContain(said); });
});

describe('specialisations (V6-R-35): one list, read by the look and by the course', () => {
  it('holds every specialisation a course knows, each once, under its own subject', async () => {
    const { PACK_MANIFESTS } = await import('../src/curriculum/packs/manifests');
    const course = Object.values(PACK_MANIFESTS).flatMap(p => Object.keys(p.specialisations).map(id => `${p.code}/${id}`)).sort();
    expect(SPECIALISATIONS.map(s => `${s.subject}/${s.id}`).sort()).toEqual(course);
  });
  it('points only at real themes, and only suggests: a theme the coach chose always wins', () => {
    for (const s of SPECIALISATIONS) if (s.theme) expect(LOOK.themes.some(t => t.id === s.theme), s.id).toBe(true);
    const look = (specialisation: string | undefined, saved = {}) => createLibrary({ subject: 'drawing', subjectName: 'Drawing', specialisation, saved }).look.theme.id;
    expect(look(undefined)).toBe('drawing.studio-peach'); expect(look('sketching')).toBe('drawing.sketchbook'); expect(look('sketching', { theme: 'drawing.ink-night' })).toBe('drawing.ink-night');
    expect(look('futsal')).toBe('drawing.studio-peach'); expect(look('something else')).toBe('drawing.studio-peach');
  });
});
