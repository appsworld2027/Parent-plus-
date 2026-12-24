// V6-R-46: the files a coach shares (visiting card, poster, WhatsApp picture and group banner) are the pictures on the screen, with the character of the subject and gender.
// Each file is taken as the phone gets it and laid beside the locked prototype's own drawing of it, in all four subjects.
import { readFileSync } from 'node:fs';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { prototype } from './compare';
import { SUBJECTS, button, go, open, type Fake, type Subject } from './identityFixture';
import { decode, type Shot } from './pixels';

type Kind = 'card' | 'creative' | 'wa';
/** What Share hands over on a browser without a share sheet: the saved files, by name. */
async function shared(page: Page, who: Subject, kind: Kind, info: TestInfo, fake: Fake = {}) {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  await open(page, who, { live: true, ...fake }); await go(page, kind);
  const files: Record<string, Shot> = {}, waiting: Promise<void>[] = [];
  page.on('download', d => { waiting.push((async () => { const name = d.suggestedFilename(), path = info.outputPath(`${who.id}-${name}`); await d.saveAs(path); files[name] = decode(readFileSync(path)); })()); });
  await button(page, 'Share').click(); await expect(page.getByTestId('v6-share')).toBeVisible(); await expect.poll(() => waiting.length).toBeGreaterThanOrEqual(kind === 'wa' ? 2 : 1); await Promise.all(waiting);
  return files;
}
/** V6's own drawing, `scale` dots to the point, with the words this coach's facts make true and the app's own copy of the character. */
async function v6(page: Page, who: Subject, kind: Kind, box: string, scale: number, info: TestInfo): Promise<Shot> {
  const browser = page.context().browser()!, p = await prototype(browser, kind, { state: `S.exp='${who.proto}';S.theme=0;S.pal=0;S.teach=null;S.sessions=parseWeek(E().sample)` });
  await p.evaluate(() => document.querySelectorAll('#p1 .sim,#p1 .frb').forEach(e => e.remove()));
  // Drawn large: the same drawing, `scale` dots to each of V6's points.
  await p.setViewportSize({ width: 390 * scale + 700, height: 812 * scale }); await p.addStyleTag({ content: `#p1{zoom:${scale};position:fixed!important;left:0;top:0;z-index:99}` });
  const file = info.outputPath(`${who.id}-${kind}-v6.png`); await p.locator(`#p1 ${box}`).screenshot({ path: file }); await p.close();
  return decode(readFileSync(file));
}
/** Two points inside V6's edge: the thin line around it is left out of a picture that is full to its edge. */
const within = (s: Shot, by: number): Shot => { const w = s.w - 2 * by, h = s.h - 2 * by, rgb = new Uint8Array(w * h * 3); for (let y = 0; y < h; y++) rgb.set(s.rgb.subarray(((y + by) * s.w + by) * 3, ((y + by) * s.w + by + w) * 3), y * w * 3); return { w, h, rgb }; };
const EDGE = 24;
/** Squares of 6 points, averaged: which are of another colour. A thing may sit 1 point away (the screens may 2); a missing character, shade or word is found. */
function unlike(want: Shot, got: Shot, at: { x: number; y: number }, scale: number): string[] {
  const cell = 6 * scale, out: string[] = [], mean = (s: Shot, x: number, y: number) => { const sum = [0, 0, 0]; let n = 0; for (let j = y; j < y + cell; j += 2) for (let i = x; i < x + cell; i += 2) { const o = (j * s.w + i) * 3; for (let k = 0; k < 3; k++) sum[k] += s.rgb[o + k]; n++; } return sum.map(v => v / n); };
  for (let y = 0; y + cell <= want.h; y += cell) for (let x = 0; x + cell <= want.w; x += cell) {
    if ((x < EDGE * scale || x + cell > want.w - EDGE * scale) && (y < EDGE * scale || y + cell > want.h - EDGE * scale)) continue; // round corners: a shared picture may be full to its edge
    const a = mean(want, x, y), like = (i: number, j: number) => { const u = x + at.x + i, v = y + at.y + j; return u >= 0 && v >= 0 && u + cell <= got.w && v + cell <= got.h && Math.max(...mean(got, u, v).map((c, k) => Math.abs(c - a[k]))) <= 14; };
    let found = like(0, 0); for (let j = -scale; j <= scale && !found; j++) for (let i = -scale; i <= scale && !found; i++) found = like(i, j);
    if (!found) out.push(`${x / scale},${y / scale}: V6 ${a.map(Math.round)}`);
  }
  return out;
}
for (const who of SUBJECTS) {
  test(`${who.id}: the card is V6's card with the character, and the code under it`, async ({ page }, info) => {
    const file = (await shared(page, who, 'card', info))['coach-plus-card.png'], want = await v6(page, who, 'card', '.vc', 3, info);
    expect(file.w).toBe(1170); expect(unlike(want, file, { x: 48, y: 48 }, 3)).toEqual([]);
  });
  test(`${who.id}: the poster is V6's poster with the character, and the code under it`, async ({ page }, info) => {
    const file = (await shared(page, who, 'creative', info))['coach-plus-poster.png'], want = await v6(page, who, 'creative', '.vc', 3, info);
    expect(file.w).toBe(1170); expect(unlike(want, file, { x: 48, y: 48 }, 3)).toEqual([]);
  });
  test(`${who.id}: the WhatsApp picture is the coach's avatar, the banner V6's with the character`, async ({ page }, info) => {
    const files = await shared(page, who, 'wa', info), banner = files['coach-plus-group.png'], picture = files['coach-plus-dp.png'];
    expect(unlike(within(await v6(page, who, 'wa', '.vc', 3, info), 6), banner, { x: 3, y: 3 }, 3)).toEqual([]);
    expect([picture.w, picture.h]).toEqual([720, 720]); expect(unlike(await v6(page, who, 'wa', '.av', 8, info), { ...picture }, { x: 0, y: 0 }, 8).filter(x => { const [i, j] = x.split(':')[0].split(',').map(Number); return Math.hypot(i + 3 - 45, j + 3 - 45) < 38; })).toEqual([]); // inside the circle WhatsApp shows
  });
}
test('no gender chosen: the avatar stands in on the card and the poster, as on the screen', async ({ page }, info) => {
  const [who] = SUBJECTS, accent = [143, 227, 196], has = (s: Shot, x: number, y: number) => { const o = (y * s.w + x) * 3; return accent.every((v, k) => Math.abs(v - s.rgb[o + k]) < 6); };
  const card = (await shared(page, who, 'card', info, { noGender: true }))['coach-plus-card.png']; // the round ground of the avatar, just inside its top
  expect(has(card, Math.round((16 + 358 - 17 - 36) * 3), Math.round((16 + 358 / 1.7 - 17 - 72 + 1.5) * 3))).toBe(true);
});
const FAILED = "Could not make that file. Try again.";
const refused = async (page: Page, kind: Kind, fake: Fake, before?: () => Promise<unknown>) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  let files = 0; page.on('download', () => { files++; }); await open(page, SUBJECTS[0], { live: true, ...fake }); await go(page, kind); await before?.();
  await button(page, 'Share').click(); await expect(page.getByTestId('v6-share')).toBeVisible(); await expect(page.getByText(FAILED)).toBeVisible(); expect(files).toBe(0);
};
for (const kind of ['card', 'creative', 'wa'] as const) test(`${kind}: a fact that names a child of the coach makes no picture at all (A8)`, async ({ page }) => { await refused(page, kind, { values: { area: 'Near Fictional Child A' } }); });
test('a character that cannot be loaded makes no picture, rather than one without the coach', async ({ page }) => {
  await refused(page, 'card', {}, () => page.evaluate(() => { const Real = window.Image, src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!; // the screen has it already; only the file's own request fails
    window.Image = function () { const img = new Real(); Object.defineProperty(img, 'src', { set: (v: string) => src.set!.call(img, v.includes('/character-') ? '/library/none.jpg' : v) }); return img; } as never; }));
});
