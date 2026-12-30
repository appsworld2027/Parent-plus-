// Every shared V6 part next to the place it appears in the locked prototype: words, places, sizes, colours, and every drawn box (fill, line, corner, gradient).
// V6-R-01, 02, 03, 04, 06, 08, 33, 40, 46. The app side is the sample page (src/ui/v6/Sample.tsx, opened with ?v6parts).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { differences, measure, prototype, serverRefused } from './compare';
import { reach } from './reach';

type Where = { route: string; state: string; sel: string; /** A change to the prototype's page that only removes review marks or freezes the clock. */ tidy?: string; skip?: string[]; /** Boxes V6 draws without an element of its own (:after, a shadow) or on the parent of what is cut out. */ also?: string[]; /** Drawn as one picture in the app; looked at by eye. */ picture?: boolean };
const at = (route: string, stage: number, sel: string, more: Partial<Where> = {}): Where => ({ route, state: `setStage(${stage})`, sel, ...more });
const CLOCK = `document.querySelectorAll('#p1 .cdn').forEach(e=>e.textContent='in 2 h 10 m 00 s')`;
/** The theme is a sample word of the subject (V6.6-CHG-45); the sample page has one for all four. today.spec.ts compares each subject's own. */
const THEME = `{const b=document.querySelector('#p1 .nxc'),t=[...b.querySelectorAll('.m')].find(e=>e.textContent.startsWith('Theme: ')),was=t.textContent.slice(7);t.textContent='Theme: Shapes to characters';b.setAttribute('aria-label',b.getAttribute('aria-label').replace(was,'Shapes to characters'))}`;
const PARTS: Record<string, Where> = {
  topbar: at('today', 10, '.top'), bottombar: at('today', 7, '.nav', { also: ['28,68 34×3', '156,-9 78×54'] }), title: at('class', 7, '.pt'),
  hero: at('today', 7, '.hero'), heroTitle: at('today', 11, '.hero'), band: at('today', 7, '.nxc', { tidy: `${CLOCK};${THEME}` }), roadmap: at('today', 3, '.c.road'), add: at('today', 7, '.adb'), doors: at('today', 7, '.tiles.tl'), rail: at('today', 7, '.rail'),
  next: at('today', 4, '.c.pri'), rhythm: at('today', 7, '.c:has(.week)'), classCard: at('classes', 7, 'button.c'), linkCard: at('menu', 7, 'button.c:last-of-type'),
  empty: at('notif', 7, '.c'), error: { route: 'plan', state: `setStage(7);S.sim='error'`, sel: '.c' }, offline: { route: 'plan', state: `setStage(7);S.sim='offline'`, sel: '.banner' }, confirmed: at('roadmap', 7, '.banner'),
  days: at('classes', 7, '.days'), segments: { route: 'feedback', state: `setStage(7);S.fbpane='msg'`, sel: '.tabs ~ .tabs' } /* under After class and To parents (V6.6-CHG-50) */, steps: at('b_academy', 2, '.seg', { tidy: `{const s=document.querySelector('#p1 .seg'),w=document.createElement('div');w.className='both';s.replaceWith(w);w.append(s,document.querySelector('#p1 .sl'))}` }),
  row: at('plan', 7, '.scr > .li') /* the first stage, not what the card above it remembers (V6.6-CHG-47) */, childRow: at('attendance', 7, '.li'), activity: at('try', 7, '.art'), stats: at('glance', 7, '.stats'), statsWide: at('sim', 7, '.stats'), tiles: at('kit', 7, '.tiles'),
  buttons: at('today', 8, '.tb'), mainButton: at('class', 7, '.scr > .btn'), plainButton: at('settings', 7, '.scr > .btn'), later: at('personalise', 7, '.later'), mic: at('b_schedule', 3, '.crd'),
  box: { route: 'feedback', state: `setStage(7)`, sel: '.x' }, field: at('par_enq', 7, 'input'), /* The page of a child has none any more (V6.6-CHG-49); My teaching draws the same bar, as long as its sample says. */ progress: at('teach', 7, '.atn .bar', { tidy: `{const b=document.querySelector('#p1 .atn .bar');b.style.width='324px';b.querySelector('i').style.width='60%'}` }), ring: at('today', 8, '.ring', { picture: true }),
  pageTop: at('page', 7, '.wh'), facts: at('page', 7, '.facts', { also: ['0,0 330×79'] }), browser: at('page', 7, '.brw', { also: ['24,17 8×8', '36,17 8×8'] }), paperTabs: at('profprev', 3, '.pvt'), avatarRow: at('personalise', 7, '.avn'), themes: at('personalise', 7, '.th'), groupLabel: at('personalise', 7, '.grp', { tidy: `document.querySelector('#p1 .pal').previousElementSibling.classList.add('grp')` }), palettes: at('personalise', 7, '.pal'), pills: at('personalise', 7, '.tb'), avatars: at('library', 7, '.avg'),
};
delete PARTS.box; // measured by the lane that uses it: its height follows the number of lines
const KEY: Record<string, string> = { drawing: 'drawing', phonetics: 'phonetics', gymnastics: 'gym', football: 'football' };

/** Cuts one element out of the prototype so that both sides are measured from their own top left corner. */
async function cut(page: Page, w: Where) {
  await page.evaluate(([tidy, sel]) => { document.querySelectorAll('.tight').forEach(e => e.classList.remove('tight')); /* closer spacing belongs to a whole screen: each screen's own spec compares it */ document.querySelectorAll('#p1 .sim,#p1 .frb,#p1 .rm svg text').forEach(e => e.remove()); if (tidy) (0, eval)(tidy);
    const e = document.querySelector(sel === '.seg' ? '#p1 .both' : `#p1 ${sel}`) as HTMLElement; if (!e) throw new Error(`not in the prototype: ${sel}`);
    const box = document.createElement('div'); box.id = 'cut'; box.style.width = `${e.getBoundingClientRect().width}px`; if (e.matches('.later')) box.style.width = 'max-content';
    e.replaceWith(box); box.append(e); e.style.margin = '0'; if (sel === '.seg') { (e.firstElementChild as HTMLElement).style.marginTop = '0'; (e.lastElementChild as HTMLElement).style.marginBottom = '0'; }
    document.getAnimations().forEach(a => a.cancel()); }, [w.tidy ?? '', w.sel]);
}
type Box = { x: number; y: number; w: number; h: number; fill: string; line: string; corner: number };
/** Everything that paints a fill, a gradient or a line. */
const boxes = (page: Page, root: string): Promise<Box[]> => page.evaluate(sel => {
  const o = document.querySelector(sel)!.getBoundingClientRect(), out: Box[] = [], n = (v: string) => parseFloat(v) || 0;
  const rgba = (c: string) => { const v = (c.match(/[\d.]+/g) ?? []).map(Number); return [...v.slice(0, 3), v[3] ?? 1]; };
  const colours = (s: string) => (s.match(/rgba?\([^)]*\)/g) ?? []).map(c => rgba(c).map((v, i) => i < 3 ? v : Math.round(v * 50) / 50).join(',')).join(' ');
  for (const e of document.querySelectorAll(`${sel} *`)) { if (e.closest('svg,.rm,.pf,[data-testid=v6-weeks],[data-testid=v6-tab-line]') && !e.matches('.pf')) continue;
    const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || !r.height || s.opacity === '0') continue;
    const flat = rgba(s.backgroundColor)[3] > 0 ? colours(s.backgroundColor) : '', grad = s.backgroundImage.includes('gradient') ? colours(s.backgroundImage) : '';
    const line = n(s.borderTopWidth) && rgba(s.borderTopColor)[3] ? colours(s.borderTopColor) : ''; if (!flat && !grad && !line) continue;
    const radius = s.borderTopLeftRadius.includes('%') ? r.width / 2 : Math.min(n(s.borderTopLeftRadius), r.height / 2, r.width / 2);
    out.push({ x: r.x - o.x, y: r.y - o.y, w: r.width, h: r.height, fill: grad || flat, line, corner: radius }); }
  return out;
}, root);
const near = (a: string, b: string) => { const p = a.split(/[ ,]/).map(Number), q = b.split(/[ ,]/).map(Number); return p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) <= (i % 4 === 3 ? 0.04 : 3)); };
const place = (b: Box) => `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.w)}×${Math.round(b.h)}`;
function boxDifferences(want: Box[], got: Box[], also: string[] = []): string[] {
  const out: string[] = [];
  for (const w of want) { const same = got.filter(g => (['x', 'y', 'w', 'h'] as const).every(k => Math.abs(g[k] - w[k]) <= 2.5)), at = `box at ${place(w)}`;
    if (!same.length) { out.push(`${at}: nothing drawn there`); continue; }
    if (w.fill && !same.some(g => near(g.fill, w.fill))) out.push(`${at} fill: V6 ${w.fill}, app ${same.map(g => g.fill).join(' | ')}`);
    if (w.line && !same.some(g => near(g.line, w.line))) out.push(`${at} line: V6 ${w.line}, app ${same.map(g => g.line).join(' | ')}`);
    if (!same.some(g => Math.abs(g.corner - w.corner) <= 1.5)) out.push(`${at} corner: V6 ${w.corner}, app ${same.map(g => g.corner).join(' | ')}`); }
  for (const g of got) if (g.fill && !also.includes(place(g)) && !want.some(w => (['x', 'y', 'w', 'h'] as const).every(k => Math.abs(g[k] - w[k]) <= 2.5))) out.push(`not in V6: a box at ${place(g)} filled ${g.fill}`);
  return out;
}
test.use({ viewport: { width: 390, height: 900 } });

/** Some parts carry sample words of one subject; the four subjects are compared where the look or the words differ by subject. */
const BY_SUBJECT = ['hero', 'band', 'roadmap', 'add', 'doors', 'rhythm', 'next', 'themes', 'palettes', 'avatars'];
/** The sample page is open and has finished moving, however long this machine needs (the test's own time limit still holds). Two things settle after the first drawing, later on a busy machine: the hero measures its four tiles and makes both rows
 *  equally tall, and a picture is placed once the size of its panel is known. */
async function settled(page: Page) {
  await page.waitForFunction(() => {
    if (!document.querySelector('[data-testid^=part-]') || !document.fonts.check('800 16px PlusJakartaSans')) return false; // the app opens once its fonts are in
    const part = (n: string) => document.querySelector(`[data-testid=part-${n}]`), tiles = [...(part('hero')?.querySelectorAll('[role=button]') ?? [])].slice(-4).map(e => e.getBoundingClientRect().height);
    if (tiles.length && Math.max(...tiles) - Math.min(...tiles) > 0.5) return false;
    if (['activity', 'pageTop', 'card'].some(n => part(n) && !part(n)!.querySelector('img'))) return false;
    if (part('hero') && !part('hero')!.querySelector('[style*="/library/character-"]') && !part('hero')!.querySelector('svg[aria-label$=avatar]')) return false;
    return [...document.images].every(i => i.complete) && document.fonts.status === 'loaded';
  });
}
async function compare(page: Page, v6: Page, names: string[], subject: string) {
  const all: Record<string, string[]> = {};
  await page.goto(`/?v6parts&subject=${subject}`); await settled(page);
  for (const name of names) {
    const w = PARTS[name]; await v6.evaluate(([k, s, r]) => (0, eval)(`S=fresh();S.fr=false;S.exp='${k}';${s};L[1]={route:'${r}',stack:[]};render()`), [KEY[subject], w.state, w.route]);
    if (name === 'error') await serverRefused(v6);
    await cut(v6, w);
    const root = `[data-testid=part-${name}]`, diff = [...differences(await measure(v6, '#cut'), await measure(page, root), w.skip), ...(w.picture ? [] : boxDifferences(await boxes(v6, '#cut'), await boxes(page, root), w.also))];
    if (diff.length) all[name] = diff;
  }
  return all;
}
test('every part matches V6 in words, place, size, colour and shape', async ({ page, browser }) => {
  const v6 = await prototype(browser, 'today', { state: 'setStage(7)' });
  expect(await compare(page, v6, Object.keys(PARTS), 'drawing')).toEqual({});
});
for (const subject of ['phonetics', 'gymnastics', 'football']) test(`the parts that change with the subject match V6 for ${subject}`, async ({ page, browser }) => {
  const v6 = await prototype(browser, 'today', { state: 'setStage(7)' });
  expect(await compare(page, v6, BY_SUBJECT, subject)).toEqual({});
});
// The type scale: 02-DESIGN-SPEC.md section 3. One text size since V6.5 (V6-R-72).
for (const [size, scale] of [['L', 1] /* chosen before V6.5: nothing changes any more (V6-R-72) */] as const) for (const width of [320, 390, 430]) test(`one text size at ${width} wide: nothing is cut off or overlaps`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 }); await page.goto(`/?v6parts&size=${size}`); await settled(page);
  expect(parseFloat(await page.getByText('Mon, 4 – 5 PM', { exact: true }).evaluate(e => getComputedStyle(e).fontSize))).toBeCloseTo(19 * scale, 1);
  expect(parseFloat(await page.getByTestId('part-topbar').getByText('plus.').evaluate(e => getComputedStyle(e).fontSize))).toBe(23); // bars keep their size, as in V6
  const wrong = await page.evaluate(() => { const out: string[] = [], swipes = new Set(['rail', 'themes', 'avatarRow', 'browser']); // wider than the phone on purpose; a long web address ends in …
    for (const part of document.querySelectorAll<HTMLElement>('[data-testid^=part-]')) { const name = part.dataset.testid!.slice(5), room = part.getBoundingClientRect(); const words: { t: string; e: Element; r: DOMRect }[] = [];
      const walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) { const e = n.parentElement!; if (e.closest('svg,textarea')) continue;
        for (const m of n.textContent!.matchAll(/\S+/g)) { const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
          for (const r of range.getClientRects()) { words.push({ t: m[0], e, r }); if (swipes.has(name)) continue;
            if (r.left < room.left - 1 || r.right > room.right + 1) out.push(`${name}: "${m[0]}" runs out of its part`);
            for (let b = e as HTMLElement | null; b && b !== part; b = b.parentElement) { const s = getComputedStyle(b), q = b.getBoundingClientRect(); if (s.display === 'inline') continue;
              if ((s.overflow !== 'visible' || parseFloat(s.borderTopWidth) > 0) && (r.right > q.right + 1 || r.left < q.left - 1 || r.bottom > q.bottom + 3 || r.top < q.top - 3)) out.push(`${name}: "${m[0]}" is cut off`);
              if (s.textOverflow === 'ellipsis' && b.scrollWidth > b.clientWidth + 1) out.push(`${name}: "${m[0]}" is shortened`); } } } }
      for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) { const [a, b] = [words[i], words[j]]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (w > 2 && h > 4) out.push(`${name}: "${a.t}" and "${b.t}" overlap`); } }
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push('the page scrolls sideways'); return [...new Set(out)]; });
  expect(wrong).toEqual([]);
});
test('the font file loads on web, one for all five weights, each drawn as the phone app draws it, and the other two fonts apply', async ({ page }) => {
  const files: string[] = []; page.on('response', r => { if (/PlusJakartaSans.*\.(ttf|woff2)/.test(r.url())) files.push(`${r.status()}`); });
  await page.goto('/?v6parts'); await expect(page.getByTestId('part-hero')).toBeVisible();
  await expect.poll(() => page.evaluate(() => [...document.fonts].filter(f => f.family.includes('PlusJakartaSans') && f.status === 'loaded').map(f => f.weight).sort().join())).toBe('400 800');
  await page.waitForLoadState('networkidle'); expect(files).toEqual(['200']);
  // Said to hold five weights is not enough: each is measured, width and ink, beside the phone app's own file of that weight, and each is wider and darker than the one before.
  const phone = ([['400Regular', 400], ['500Medium', 500], ['600SemiBold', 600], ['700Bold', 700], ['800ExtraBold', 800]] as const).map(([name, weight]) => ({ weight, file: readFileSync(`assets/fonts/PlusJakartaSans_${name}.ttf`).toString('base64') }));
  const drawn = await page.evaluate(async list => { const draw = (font: string) => { const e = document.createElement('canvas'); e.width = 1300; e.height = 140; const c = e.getContext('2d')!; c.font = font; c.fillText('Explore Class Activities', 10, 100); const d = c.getImageData(0, 0, e.width, e.height).data; let ink = 0; for (let i = 3; i < d.length; i += 4) ink += d[i] / 255; return { width: c.measureText('Explore Class Activities').width, ink }; };
    return Promise.all(list.map(async ({ weight, file }) => { const own = new FontFace(`Phone${weight}`, `url(data:font/ttf;base64,${file})`); document.fonts.add(await own.load()); return { weight, web: draw(`${weight} 100px PlusJakartaSans, monospace`), phone: draw(`100px Phone${weight}, monospace`) }; })); }, phone);
  for (const [i, { weight, web, phone: want }] of drawn.entries()) { expect(Math.abs(web.width / want.width - 1), `width of ${weight}`).toBeLessThan(0.002); expect(Math.abs(web.ink / want.ink - 1), `ink of ${weight}`).toBeLessThan(0.01);
    if (i) { expect(web.width, `${weight} is wider than the weight before`).toBeGreaterThan(drawn[i - 1].web.width + 1); expect(web.ink / drawn[i - 1].web.ink, `${weight} is darker than the weight before`).toBeGreaterThan(1.03); } }
  // Loaded is not enough: the same words must be drawn with it, so they are not as wide as in the fallback.
  const wide = (font: string) => page.evaluate(f => { const c = document.createElement('canvas').getContext('2d')!; c.font = f; return c.measureText('Explore Class Activities').width; }, font);
  expect(Math.abs(await wide('700 20px PlusJakartaSans, monospace') - await wide('700 20px monospace'))).toBeGreaterThan(5);
  // Signs our font does not have (⚡ ✓ →) come from the same list of other fonts as in V6.
  expect((await page.getByText('Mon, 4 – 5 PM', { exact: true }).evaluate(e => getComputedStyle(e).fontFamily)).replace(/"/g, '')).toBe('PlusJakartaSans, Inter, system-ui, sans-serif');
  for (const [id, start] of [['classic', 'Georgia'], ['clean', 'system-ui'], ['rounded', 'PlusJakartaSans']]) { await page.goto(`/?v6parts&only=band&font=${id}`); expect((await page.getByText('Mon, 4 – 5 PM', { exact: true }).evaluate(e => getComputedStyle(e).fontFamily)).startsWith(start)).toBe(true); }
});
test('with reduced motion the first week picture stays, nothing shimmers and no confetti falls (V6-R-08)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.clock.install(); await page.goto('/?v6parts&only=roadmap,loading&confetti');
  const shown = () => page.getByTestId('v6-weeks').evaluate(e => [...e.children].map(k => getComputedStyle(k).opacity).join());
  await expect.poll(shown).toBe('1,0,0,0'); await page.clock.runFor(7000); expect(await shown()).toBe('1,0,0,0');
  await expect(page.getByTestId('v6-confetti')).toHaveCount(0);
  expect(await page.getByTestId('v6-loading').evaluate(e => [...e.children].map(k => `${getComputedStyle(k).backgroundPosition} ${k.getAnimations().length}`))).toEqual(Array(4).fill('0% 0% 0'));
});
test('the week pictures change every 3 seconds, one at a time', async ({ page }) => {
  await page.goto('/?v6parts&only=roadmap'); await expect(page.getByTestId('v6-weeks')).toBeAttached();
  const at = (ms: number) => page.getByTestId('v6-weeks').evaluate((e, t) => [...e.children].map(k => { const [a] = k.getAnimations(); a.pause(); a.currentTime = t; return getComputedStyle(k).opacity; }).join(), ms);
  for (const [ms, shown] of [[1500, '1,0,0,0'], [4500, '0,1,0,0'], [7500, '0,0,1,0'], [10_500, '0,0,0,1'], [13_500, '1,0,0,0']] as const) expect(await at(ms), `at ${ms}`).toBe(shown);
});
test('no gender chosen: the neutral avatar in the ring; a gender: that character (V6-R-46)', async ({ page }) => {
  await page.goto('/?v6parts&only=hero&gender='); await expect(page.getByTestId('part-hero').locator('svg[aria-label="Neutral, wavy hair avatar"]')).toBeVisible();
  for (const [g, word] of [['F', 'female'], ['M', 'male']]) { await page.goto(`/?v6parts&only=hero&gender=${g}`); await expect(page.locator(`[style*="character-drawing-${word}"]`)).toHaveCount(1); }
});
test('a question opens as a sheet, is read as a dialog, and closes', async ({ page }) => {
  await page.goto('/?v6parts&only=band&ask'); await expect(page.getByRole('dialog', { name: 'Leave without saving?' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep editing', exact: true }).click(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0);
});
/** Every shape of a drawing with its place and paint, so two drawings can be compared exactly. */
const shapes = (page: Page, sel: string) => page.evaluate(s => [...document.querySelectorAll(s)].map(svg => [...svg.querySelectorAll('path,rect,circle,ellipse')].map(e => { const c = getComputedStyle(e), at = ['d', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r'].map(k => (e.getAttribute(k) ?? '').replace(/(\.\d*?)0+(?=\D|$)/g, '$1')).join('|'); return `${e.tagName} ${at} ${c.fill} ${c.stroke} ${c.stroke === 'none' ? '' : c.strokeWidth} ${c.opacity}`; })), sel);
for (const subject of ['drawing', 'phonetics', 'gymnastics', 'football']) test(`every avatar is its own painted picture on the ${subject} accent (V6-AVA, V6-R-40; founder, 27 Dec 2026)`, async ({ page, browser }) => {
  const v6 = await prototype(browser, 'library', { state: `S.exp='${KEY[subject]}'` }); await page.goto(`/?v6parts&only=avatars&subject=${subject}`); await expect(page.getByTestId('part-avatars')).toBeVisible();
  const ground = async (on: Page, sel: string) => (await shapes(on, sel)).map(x => x.at(-1)); expect(await ground(page, '[data-testid=part-avatars] svg')).toEqual(await ground(v6, '#p1 .avg svg'));
  const files = await page.locator('[data-testid=part-avatars] svg image').evaluateAll(all => all.map(e => e.getAttribute('href'))); expect(files.length).toBeGreaterThanOrEqual(18); expect(new Set(files).size).toBe(files.length);
  for (const f of files) expect((await page.request.get(f!)).headers()['content-type']).toBe('image/webp');
});
test('an avatar whose picture cannot be fetched is V6’s small drawing, never an empty circle', async ({ page }) => {
  await page.route(/\/library\/avatar-/, r => r.abort()); await page.goto('/?v6parts&only=avatars'); await expect(page.getByTestId('part-avatars')).toBeVisible();
  const drawn = page.locator('[data-testid=part-avatars] svg'); await expect(drawn.locator('image')).toHaveCount(0); expect(await drawn.first().locator('path').count()).toBeGreaterThan(2);
});
test('the icons on Today are V6’s own drawings', async ({ page, browser }) => {
  const v6 = await prototype(browser, 'today', { state: 'setStage(7)' }); await page.goto('/?v6parts&only=hero,add,doors'); await expect(page.getByTestId('part-doors')).toBeVisible();
  for (const [part, sel] of [['hero', '.hq'], ['add', '.adb'], ['doors', '.tl']]) { const want = await shapes(v6, `#p1 ${sel} svg`); expect(want.length).toBeGreaterThan(1); expect(await shapes(page, `[data-testid=part-${part}] svg`)).toEqual(want); }
});
test('all 50 characters load, each its own picture (V6-CHR, V6-R-46)', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 1400 }); await page.goto('/?v6parts&people'); await expect(page.getByTestId('people-cricket')).toBeVisible();
  const seen = () => page.evaluate(() => [...new Set([...document.querySelectorAll<HTMLImageElement>('img[src*="/library/character-"]')].filter(i => i.complete && i.naturalWidth > 0).map(i => i.src))].length); await expect.poll(seen).toBe(50);
});
test('the chosen page tab carries the accent line that fills in 3 seconds; with reduced motion it is simply full', async ({ page }) => {
  const line = page.getByTestId('v6-tab-line'), wide = () => line.evaluate(e => e.getBoundingClientRect().width);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/?v6parts&only=paperTabs'); await expect(line).toHaveCSS('background-color', 'rgb(143, 227, 196)');
  const full = await wide(), tab = (await page.getByRole('button', { name: 'About', exact: true }).boundingBox())!, at = (await line.boundingBox())!;
  expect(full).toBeCloseTo(tab.width - 38, 0); expect(at.height).toBe(2); expect(tab.y + tab.height - at.y - at.height).toBeCloseTo(5, 0); // 4 inside the tab's 1 pt line
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto('/?v6parts&only=paperTabs'); await expect(line).toBeAttached(); const early = await wide(); expect(early).toBeLessThan(full * 0.8); await expect.poll(wide, { timeout: 5000 }).toBeCloseTo(full, 0);
});
// One test a part: seventeen page loads did not fit in one test's 30 seconds on GitHub.
for (const part of ['topbar', 'title', 'segments', 'pills', 'palettes', 'avatarRow', 'avatars', 'later', 'mainButton', 'plainButton', 'mic', 'days', 'paperTabs', 'add', 'doors', 'tiles', 'hero']) test(`every control in ${part} answers in an area of at least 44 by 44, drawn as before`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto(`/?v6parts&only=${part}`); const all = page.getByTestId(`part-${part}`).locator('button,[role=button],[role=radio]'); await expect(all.first()).toBeVisible();
  for (let i = 0; i < await all.count(); i++) { const c = all.nth(i), name = `${part}: ${await c.evaluate(e => e.getAttribute('aria-label') || e.textContent)}`; const r = await reach(c); expect.soft(r.w, `${name} width`).toBeGreaterThanOrEqual(44); expect.soft(r.h, `${name} height`).toBeGreaterThanOrEqual(44); }
});
