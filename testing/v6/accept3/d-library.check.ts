// P303, rules 04, 07, 35, 42, 45: the shipped library asked by its own door.
import { createHash } from 'node:crypto'; import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createLibrary, loadThemeCopy, LOOK, parseRelease, PICTURES, refreshRelease, savedRelease, SPECIALISATIONS } from '../../../src/library';
const D = 'src/library/data/copy/', json = (f: string) => JSON.parse(readFileSync(D + f, 'utf8')), TONES = ['playful', 'friendly', 'professional'];
const lines: string[] = []; const T = (n: string, ok: boolean, saw: unknown) => { const l = `${ok ? 'ok  ' : 'FAIL'} ${n}: ${JSON.stringify(saw)?.slice(0, 500)}`; lines.push(l); console.log(l); };
test('library', async () => {
  // 42: one line per place, theme and tone
  const bad: string[] = [], tones = json('tones.en.json'); for (const [slot, by] of Object.entries<any>(tones)) for (const t of TONES) if (!by[t]?.length || by[t].some((x: string) => !x.trim())) bad.push(`${slot}/${t}:${by[t]?.length}`);
  T('R42 tone slots', !bad.length, { slots: Object.keys(tones).length, bad });
  const slots = ['page.headline', 'page.about', 'roadmap.title', 'poster.headline'], badT: string[] = []; let n = 0;
  for (const th of LOOK.themes) { const set = json(`themes/${th.subject}.en.json`)[th.id]; for (const t of TONES) for (const s of slots) { n++; if (!set?.[t]?.[s]?.length) badT.push(`${th.id}/${t}/${s}:${set?.[t]?.[s]?.length}`); } }
  T('R42 theme lines', !badT.length && n === 12 * 3 * 4, { n, badT }); { const texts = new Set<string>(); let two = 0; for (const th of LOOK.themes) { const c = await loadThemeCopy(th.subject); for (const t of TONES) for (const s of slots) { const l = createLibrary({ subject: th.subject, subjectName: th.subject, themeCopy: c, saved: { theme: th.id, tone: t } }), a = l.themeText(s as never), b = l.themeText(s as never); if (a !== b || !a) two++; texts.add(`${th.id}|${t}|${s}|${a}`); } } T('R42 the door gives one and the same line', !two && texts.size === n, texts.size); }
  const any = json('themes/any.en.json').any; T('R42 any lines', TONES.every(t => slots.every(s => any[t][s].length >= 1)), Object.keys(any));
  // 04: sets, defaults, determinism
  for (const s of ['drawing', 'phonetics', 'gymnastics', 'football']) { const th = LOOK.themes.filter(x => x.subject === s), pa = LOOK.palettes.filter(x => x.subject === s); T(`R04 ${s}`, th.filter(x => x.default).length === 1 && pa.filter(x => x.default).length === 1, { themes: th.map(x => x.name), palettes: pa.map(x => x.name) }); }
  T('R05 no gender in the look data', !/gender|female|male\b/i.test(JSON.stringify([LOOK.themes, LOOK.palettes])), 'searched themes and palettes');
  const copy = await loadThemeCopy('drawing'), L = (saved: any, subject = 'drawing', extra: any = {}) => createLibrary({ subject, subjectName: subject, saved, themeCopy: copy, ...extra });
  const seen = new Set<string>(); let diff = 0; for (const theme of LOOK.themes.filter(x => x.subject === 'drawing')) for (const palette of LOOK.palettes.filter(x => x.subject === 'drawing')) for (const avatar of LOOK.avatars) for (const tone of TONES) for (const font of LOOK.fonts) for (const size of LOOK.textSizes) {
    const c = { theme: theme.id, palette: palette.id, avatar: avatar.id, tone, font: font.id, textSize: size.id }, a = JSON.stringify(L(c).look); if (a !== JSON.stringify(L({ ...c }).look)) diff++; seen.add(a); }
  T('R04 same choice same look, each choice its own', diff === 0 && seen.size === 3 * LOOK.palettes.filter(x => x.subject === 'drawing').length * LOOK.avatars.length * 3 * LOOK.fonts.length * 3, { looks: seen.size, diff });
  T('R04 unknown and foreign ids fall back', JSON.stringify(L({ theme: 'football.floodlight', palette: '#fff', tone: 'rude', font: 'x', textSize: '9' }).look) === JSON.stringify(L({}).look), L({ theme: 'football.floodlight' }).look.theme.id);
  // 07: files
  const by = new Map<string, string[]>(); const missing: string[] = []; for (const p of PICTURES) for (const f of p.files) { const at = 'public' + f.path; if (!existsSync(at)) { missing.push(at); continue; } const h = createHash('sha256').update(readFileSync(at)).digest('hex'); by.set(h, [...(by.get(h) ?? []), p.id]); }
  T('R07 every file there, none for two pictures', !missing.length && [...by.values()].every(x => new Set(x).size === 1), { files: by.size, missing, twice: [...by.values()].filter(x => new Set(x).size > 1) });
  T('R07 alt words all different', new Set(PICTURES.filter(p => p.kind !== 'scene').map(p => p.alt)).size === PICTURES.filter(p => p.kind !== 'scene').length, PICTURES.filter(p => p.kind !== 'scene').map(p => p.alt).filter((a, i, l) => l.indexOf(a) !== i));
  // 35
  const ids = SPECIALISATIONS.map(s => s.id), themes = new Set(LOOK.themes.map(t => t.id)); T('R35 one list, ids once, themes exist', new Set(SPECIALISATIONS.map(s => s.subject + s.id)).size === ids.length && SPECIALISATIONS.every(s => s.theme === null || themes.has(s.theme)), { n: ids.length, bad: SPECIALISATIONS.filter(s => s.theme && !themes.has(s.theme)) });
  T('R35 the suggested look follows, a chosen one wins', L({}, 'drawing', { specialisation: 'mandala' }).look.theme.id === 'drawing.ink-night' && L({ theme: 'drawing.studio-peach' }, 'drawing', { specialisation: 'mandala' }).look.theme.id === 'drawing.studio-peach', L({}, 'drawing', { specialisation: 'mandala' }).look.theme.id);
  T('R35 the three named examples are in the list', ['bharatanatyam', 'watercolour', 'sounds with actions'].every(x => ids.some(i => i.toLowerCase().includes(x))), ids);
  // 45 and 48: releases that are broken, hostile or half there
  const good = { version: 3, copy: { 'app|common.today': 'My day' } }; T('R48 control: a good release is used', L({}, 'drawing', { release: parseRelease(good) }).text('common.today' as never) === 'My day' && L({}).text('common.today' as never) !== 'My day', parseRelease(good));
  for (const [k, raw] of Object.entries({ null: null, text: 'oops', array: [], noversion: { copy: {} }, zero: { version: 0, copy: {} }, nocopy: { version: 2 } })) T(`R45 refused: ${k}`, parseRelease(raw) === null, null);
  const odd = parseRelease({ version: 2, copy: { 'app|common.classes': '   ', 'app|common.growth': '{name}', 'app|common.ideas': 5, 'app|x': 'y'.repeat(500), '__proto__': 'x' } }); T('R45 blank, placeholder-only, number and endless lines are dropped', Object.keys(odd!.copy).length === 0, odd);
  const st = (v: string | null) => { let x = v; return { get: async () => x, set: async (y: string) => { x = y; } }; }; const cur = parseRelease(good);
  T('R45 failing and malformed downloads keep the last good one', (await refreshRelease({ newestVersion: async () => { throw new Error('off'); }, read: async () => null }, st(null), cur)) === cur && (await refreshRelease({ newestVersion: async () => 9, read: async () => ({ version: 9 }) }, st(null), cur)) === cur && (await refreshRelease({ newestVersion: async () => 9, read: async () => { throw new Error('off'); } }, st(null), cur)) === cur, cur?.version);
  T('R45 broken store', (await savedRelease(st('{broken'))) === null, null);
  appendFileSync(`${process.env.A3_OUT ?? '.'}/library.log`, lines.join('\n') + '\n');
  expect(lines.filter(l => l.startsWith('FAIL'))).toEqual([]);
});
