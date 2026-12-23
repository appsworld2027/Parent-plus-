// Every shared V6 part next to the place it appears in the locked prototype: words, places, sizes, colours, and every drawn box (fill, line, corner, gradient).
// V6-R-01, 02, 03, 04, 06, 08, 33, 40, 46. The app side is the sample page (src/ui/v6/Sample.tsx, opened with ?v6parts).
import { expect, test, type Page } from '@playwright/test';
import { differences, measure, prototype } from './compare';

type Where = { route: string; state: string; sel: string; /** A change to the prototype's page that only removes review marks or freezes the clock. */ tidy?: string; skip?: string[]; skipBox?: string };
const at = (route: string, stage: number, sel: string, more: Partial<Where> = {}): Where => ({ route, state: `setStage(${stage})`, sel, ...more });
const CLOCK = `document.querySelectorAll('#p1 .cdn').forEach(e=>e.textContent='in 2 h 10 m 00 s')`;
const PARTS: Record<string, Where> = {
  topbar: at('today', 10, '.top'), bottombar: at('today', 7, '.nav'), title: at('class', 7, '.pt'),
  hero: at('today', 7, '.hero'), heroTitle: at('today', 11, '.hero'), band: at('today', 7, '.nxc', { tidy: CLOCK }), roadmap: at('today', 7, '.c.road'), add: at('today', 7, '.adb'), doors: at('today', 7, '.tiles.tl'), rail: at('today', 7, '.rail'),
  next: at('today', 4, '.c.pri'), rhythm: at('today', 7, '.c:has(.week)'), classCard: at('classes', 7, 'button.c'), linkCard: at('menu', 7, 'button.c:last-of-type'),
  empty: at('notif', 7, '.c'), error: { route: 'plan', state: `setStage(7);S.sim='error'`, sel: '.c' }, offline: { route: 'plan', state: `setStage(7);S.sim='offline'`, sel: '.banner' }, confirmed: at('roadmap', 7, '.banner'),
  days: at('classes', 7, '.days'), segments: at('feedback', 7, '.tabs'), steps: at('b_academy', 2, '.seg', { tidy: `{const s=document.querySelector('#p1 .seg'),w=document.createElement('div');w.className='both';s.replaceWith(w);w.append(s,document.querySelector('#p1 .sl'))}` }),
  row: at('plan', 7, '.li'), childRow: at('attendance', 7, '.li'), activity: at('try', 7, '.art'), stats: at('glance', 7, '.stats'), tiles: at('kit', 7, '.tiles'),
  buttons: at('today', 8, '.tb'), mainButton: at('class', 7, '.scr > .btn'), plainButton: at('settings', 7, '.scr > .btn'), later: at('personalise', 7, '.later'), mic: at('b_schedule', 3, '.av'),
  box: { route: 'feedback', state: `setStage(7)`, sel: '.x' }, field: at('par_enq', 7, 'input'), progress: at('student', 7, '.bar'), ring: at('today', 8, '.ring'),
  pageTop: at('page', 7, '.wh'), facts: at('page', 7, '.facts'), browser: at('page', 7, '.brw'), paperTabs: at('profprev', 3, '.pvt'), pills: at('personalise', 7, '.tb'), avatars: at('library', 7, '.avg'),
};
delete PARTS.box; // measured by the lane that uses it: its height follows the number of lines
const KEY: Record<string, string> = { drawing: 'drawing', phonetics: 'phonetics', gymnastics: 'gym', football: 'football' };

/** Cuts one element out of the prototype so that both sides are measured from their own top left corner. */
async function cut(page: Page, w: Where) {
  await page.evaluate(([tidy, sel]) => { document.querySelectorAll('#p1 .sim').forEach(e => e.remove()); if (tidy) (0, eval)(tidy);
    const e = document.querySelector(sel === '.seg' ? '#p1 .both' : `#p1 ${sel}`) as HTMLElement; if (!e) throw new Error(`not in the prototype: ${sel}`);
    const box = document.createElement('div'); box.id = 'cut'; box.style.width = `${e.getBoundingClientRect().width}px`; if (getComputedStyle(e).display === 'inline-block') box.style.width = 'max-content';
    e.replaceWith(box); box.append(e); e.style.margin = '0'; if (sel === '.seg') { (e.firstElementChild as HTMLElement).style.marginTop = '0'; (e.lastElementChild as HTMLElement).style.marginBottom = '0'; }
    document.getAnimations().forEach(a => a.cancel()); }, [w.tidy ?? '', w.sel]);
}
type Box = { x: number; y: number; w: number; h: number; fill: string; line: string; corner: number };
/** Everything that paints a fill, a gradient or a line. */
const boxes = (page: Page, root: string): Promise<Box[]> => page.evaluate(sel => {
  const o = document.querySelector(sel)!.getBoundingClientRect(), out: Box[] = [], n = (v: string) => parseFloat(v) || 0;
  const rgba = (c: string) => { const v = (c.match(/[\d.]+/g) ?? []).map(Number); return [...v.slice(0, 3), v[3] ?? 1]; };
  const colours = (s: string) => (s.match(/rgba?\([^)]*\)/g) ?? []).map(c => rgba(c).map((v, i) => i < 3 ? v : Math.round(v * 50) / 50).join(',')).join(' ');
  for (const e of document.querySelectorAll(`${sel} *`)) { if (e.closest('svg,.rm,.pf,[data-testid=v6-weeks]') && !e.matches('.pf')) continue;
    const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || !r.height || s.opacity === '0') continue;
    const flat = rgba(s.backgroundColor)[3] > 0 ? colours(s.backgroundColor) : '', grad = s.backgroundImage.includes('gradient') ? colours(s.backgroundImage) : '';
    const line = n(s.borderTopWidth) && rgba(s.borderTopColor)[3] ? colours(s.borderTopColor) : ''; if (!flat && !grad && !line) continue;
    const radius = s.borderTopLeftRadius.includes('%') ? r.width / 2 : Math.min(n(s.borderTopLeftRadius), r.height / 2, r.width / 2);
    out.push({ x: r.x - o.x, y: r.y - o.y, w: r.width, h: r.height, fill: grad || flat, line, corner: radius }); }
  return out;
}, root);
const near = (a: string, b: string) => { const p = a.split(/[ ,]/).map(Number), q = b.split(/[ ,]/).map(Number); return p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) <= (i % 4 === 3 ? 0.04 : 3)); };
function boxDifferences(want: Box[], got: Box[]): string[] {
  const out: string[] = [];
  for (const w of want) { const same = got.filter(g => (['x', 'y', 'w', 'h'] as const).every(k => Math.abs(g[k] - w[k]) <= 2.5)), at = `box at ${Math.round(w.x)},${Math.round(w.y)} ${Math.round(w.w)}×${Math.round(w.h)}`;
    if (!same.length) { out.push(`${at}: nothing drawn there`); continue; }
    if (w.fill && !same.some(g => near(g.fill, w.fill))) out.push(`${at} fill: V6 ${w.fill}, app ${same.map(g => g.fill).join(' | ')}`);
    if (w.line && !same.some(g => near(g.line, w.line))) out.push(`${at} line: V6 ${w.line}, app ${same.map(g => g.line).join(' | ')}`);
    if (!same.some(g => Math.abs(g.corner - w.corner) <= 1.5)) out.push(`${at} corner: V6 ${w.corner}, app ${same.map(g => g.corner).join(' | ')}`); }
  return out;
}
test.use({ viewport: { width: 388, height: 900 } }); // the prototype's phone is 388 wide inside its frame

/** Some parts carry sample words of one subject; the four subjects are compared where the look or the words differ by subject. */
const BY_SUBJECT = ['hero', 'band', 'roadmap', 'add', 'doors', 'rhythm', 'next'];
async function compare(page: Page, v6: Page, names: string[], subject: string) {
  const all: Record<string, string[]> = {};
  await page.goto(`/?v6parts&subject=${subject}`); await expect(page.getByTestId(`part-${names[0]}`)).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.fonts.check("800 16px PlusJakartaSans"))).toBe(true);
  for (const name of names) {
    const w = PARTS[name]; await v6.evaluate(([k, s, r]) => (0, eval)(`S=fresh();S.fr=false;S.exp='${k}';${s};L[1]={route:'${r}',stack:[]};render()`), [KEY[subject], w.state, w.route]);
    await cut(v6, w);
    const root = `[data-testid=part-${name}]`, diff = [...differences(await measure(v6, '#cut'), await measure(page, root), w.skip), ...boxDifferences(await boxes(v6, '#cut'), await boxes(page, root))];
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
