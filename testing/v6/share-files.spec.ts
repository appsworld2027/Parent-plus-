// V6-R-46: the files a coach shares (visiting card, poster, WhatsApp picture and group banner) are the pictures on the screen, with the character of the subject and gender.
// Each file is taken as the phone gets it and laid beside the locked prototype's own drawing of it, in all four subjects.
import { readFileSync } from 'node:fs';
import jsQR from 'jsqr';
import { expect, test, type Download, type Page, type TestInfo } from '@playwright/test';
import { prototype } from './compare';
import { FROM_KIT, HOST, SUBJECTS, button, go, open, type Fake, type Subject, likeSafari, slowly } from './identityFixture';
import { decode, type Shot } from './pixels';

type Kind = 'card' | 'creative' | 'wa' | 'brochure' | 'qr';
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
  await p.evaluate(() => document.querySelectorAll('#p1 .sim,#p1 .frb,#p1 .vc .chip').forEach(e => e.remove())); // the poster's "New batch · admissions open": nothing records it (QA-DEF-13442)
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
/** The address a phone reads from the picture. */
const scan = (s: Shot) => { const all = new Uint8ClampedArray(s.w * s.h * 4); for (let i = 0; i < s.w * s.h; i++) { all.set(s.rgb.subarray(i * 3, i * 3 + 3), i * 4); all[i * 4 + 3] = 255; } return jsQR(all, s.w, s.h)?.data; };
for (const who of SUBJECTS) test(`${who.id}: the QR code's file is the code of its screen, with its one line, and it opens the coach's page (QA-DEF-14200)`, async ({ page }, info) => {
  const files = await shared(page, who, 'qr', info), file = files['coach-plus-qr.png']; expect(Object.keys(files)).toEqual(['coach-plus-qr.png']);
  expect(scan(file)).toBe(`https://${HOST}/c/${who.coach}-${who.proto === 'gym' ? 'gymnastics' : who.proto}`.toLowerCase());
  // The white panel is V6's own, 128 points drawn 1.6 times, dark code on white; nothing but the line stands under it.
  const at = (x: number, y: number) => [...file.rgb.subarray((Math.round(y) * file.w + Math.round(x)) * 3, (Math.round(y) * file.w + Math.round(x)) * 3 + 3)], dots = file.w / 390, left = (390 - 204.8) / 2;
  for (const [x, y] of [[left + 5, 14 + 102], [left + 199, 14 + 102], [195, 14 + 4], [195, 14 + 200]]) expect(at(x * dots, y * dots), `${x},${y}`).toEqual([255, 255, 255]); expect(at((left - 4) * dots, 116 * dots)).not.toEqual([255, 255, 255]); expect(file.w).toBeGreaterThanOrEqual(1170);
  let dark = 255 * 3; for (let y = Math.round(40 * dots); y < 200 * dots; y += 3) for (let x = Math.round((left + 20) * dots); x < (left + 185) * dots; x += 3) dark = Math.min(dark, at(x, y).reduce((a, b) => a + b)); expect(dark, 'the code is dark, not tinted').toBeLessThan(120);
});
for (const screen of ['card', 'creative', 'wa', 'brochure'] as const) test(`${screen}: the name kids use stands on the screen, not "Coach" and the first name (QA-DEF-14401)`, async ({ page }) => {
  await open(page, SUBJECTS[3], { live: true, callName: 'Rohan Sir', accountName: 'Rohan Sen' }); await go(page, screen); const box = page.getByTestId(`v6-${screen}`);
  await expect(box).toContainText(screen === 'card' || screen === 'wa' ? 'Rohan Sir' : 'with Rohan Sir'); await expect(box).not.toContainText('Coach Rohan'); if (screen === 'wa') await expect(box).toContainText('Rohan Sir · Football');
});
test('the brochure file has the name kids use (QA-DEF-14401)', async ({ page }) => { const { words } = await brochure(page, SUBJECTS[3], { callName: 'Rohan Sir', accountName: 'Rohan Sen' }); expect(words.join(' ')).toContain('with Rohan Sir'); expect(words.join(' ')).not.toContain('Coach Rohan'); });
test('with the box empty the brochure says "Coach" and the first name to its last line (QA-DEF-14466)', async ({ page }) => { const { words } = await brochure(page, SUBJECTS[3]); expect(words.join(' ')).toContain(`after Coach ${SUBJECTS[3].coach} reviews them`); });
test('no gender chosen: the avatar stands in on the card, the poster and the banner, as on the screen (V6-R-46)', async ({ page }, info) => {
  const [who] = SUBJECTS, accent = [143, 227, 196], files: Record<string, Shot> = await shared(page, who, 'card', info, { noGender: true });
  for (const kind of ['creative', 'wa'] as const) { await button(page, 'Back').click(); await button(page, 'Back').click(); await expect(page.getByTestId('v6-kit')).toBeVisible(); await page.getByRole('button', { name: FROM_KIT[kind] }).click(); await expect(page.getByTestId(`v6-${kind}`).locator('svg').first()).toBeVisible();
    if (kind === 'wa') await expect(page.getByTestId('v6-wa').getByLabel(/ avatar$/).filter({ visible: true })).toHaveCount(2); // the picture and the banner
    const saved: Promise<void>[] = []; const take = (d: Download) => { saved.push((async () => { const path = info.outputPath(`no-gender-${d.suggestedFilename()}`); await d.saveAs(path); files[d.suggestedFilename()] = decode(readFileSync(path)); })()); }; page.on('download', take);
    await button(page, 'Share').click(); await expect.poll(() => saved.length).toBeGreaterThanOrEqual(kind === 'wa' ? 2 : 1); await Promise.all(saved); page.off('download', take); await expect(page.getByTestId('v6-share')).toBeVisible(); }
  // The avatar's round ground, just inside its top: in points of the drawing, three dots each.
  const ground = (name: string, x: number, y: number) => { const s = files[name], o = (Math.round(y * 3) * s.w + Math.round(x * 3)) * 3; expect(accent.every((v, k) => Math.abs(v - s.rgb[o + k]) < 6), `${name}: ${s.rgb.slice(o, o + 3)}`).toBe(true); };
  ground('coach-plus-card.png', 16 + 358 - 17 - 36, 16 + 358 / 1.7 - 17 - 72 + 1.5); ground('coach-plus-group.png', 358 - 17 - 36 - 1, 358 / 2.4 - 17 - 72 - 1 + 1.5);
  ground('coach-plus-poster.png', 16 + 17 + 48, 16 + 358 / 0.85 - 17 - 6 - 19.6 - 6 - 64 - 14 - 96 + 1.5);
});
const FAILED = "Could not make that file. Try again.";
/** The coach is told what stands in the way and where to change it; never the child's name, never the words themselves. */
const unfit = (what: string) => `Your ${what} cannot be shown in public. Change it on your page.`;
const refused = async (page: Page, kind: Kind, fake: Fake, before?: () => Promise<unknown>, says = FAILED) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  let files = 0; page.on('download', () => { files++; }); await open(page, SUBJECTS[0], { live: true, ...fake }); await before?.(); await go(page, kind);
  await button(page, 'Share').click(); await expect(page.getByTestId('v6-share')).toBeVisible(); await expect(page.getByText(says, { exact: true })).toBeVisible(); expect(files).toBe(0);
};
for (const kind of ['card', 'creative', 'wa'] as const) test(`${kind}: a fact that names a child of the coach makes no picture at all (A8)`, async ({ page }) => { await refused(page, kind, { values: { area: 'Near Fictional Child A' } }, undefined, unfit('area')); });
for (const kind of ['card', 'creative', 'wa', 'brochure'] as const) test(`${kind}: a place that reads like a street address makes no file, and the coach is told which detail to change`, async ({ page }) => { await refused(page, kind, { values: { area: 'Koramangala 5th Block, Bengaluru' } }, undefined, unfit('area')); });
test('an age group that cannot be shown is named too', async ({ page }) => { await refused(page, 'card', { values: { age_group: 'Call 98765 43210' } }, undefined, unfit('age group')); });
/** The words of a PDF as a reader finds them: printed ones, and those drawn as a picture by the unseen letters over them, read through the file's own table of letters. */
const brochure = async (page: Page, who: Subject, fake: Fake = {}) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); }); await open(page, who, { live: true, ...fake }); await go(page, 'brochure'); const screen = await page.getByTestId('v6-brochure').innerText(), coming = page.waitForEvent('download'); await button(page, 'Share').click();
  const path = test.info().outputPath('brochure.pdf'); await (await coming).saveAs(path); const file = readFileSync(path).toString('latin1');
  const units = (hex: string) => String.fromCharCode(...hex.match(/.{4}/g)!.map(h => parseInt(h, 16))), letters = new Map([...file.matchAll(/^<([0-9A-F]{4})> <((?:[0-9A-F]{4})+)>$/gm)].map(m => [m[1], units(m[2])]));
  return { file, screen, words: [...file.matchAll(/\((.*)\) Tj|<([0-9A-F]+)> Tj/g)].map(m => m[1] ?? m[2].match(/.{4}/g)!.map(c => letters.get(c) ?? '?').join('')) };
};
for (const who of SUBJECTS) test(`${who.id}: the brochure file has the title of its screen, the page's fee, and no word about a plan (QA-DEF-13800, 13802, 13803)`, async ({ page }) => {
  const { words, screen } = await brochure(page, who, { values: { activity: 'Superstar art with prizes', price_note: 'Rs 1500 a month' } });
  expect(words[0]).toMatch(/ Programme$/); expect(words[1]).toBe(`with Coach ${who.coach}`); expect(screen).toContain(words[0]); expect(screen).toContain(words[1]); const all = words.join(' '); expect(all).toContain('Rs 1500 a month'); expect(all).not.toMatch(/Superstar|approves|ask the coach/);
});
test('a coach whose name and place are in Hindi gets a brochure that shows them (QA-DEF-13801)', async ({ page }) => {
  const { file, words } = await brochure(page, { ...SUBJECTS[0], coach: 'मीरा', area: 'इंदिरानगर' } as never); expect(words).toEqual(expect.arrayContaining(['with Coach मीरा', 'इंदिरानगर'])); expect(file.match(/\/L\d+ Do/g)!.length).toBeGreaterThanOrEqual(3);
  // The picture of "with Coach मीरा" begins under the tails of the title above it (24 points: its g reaches 5 below the line).
  const title = Number(/F2 24 Tf .*? Td/.exec(file)![0].split(' ').at(-2)), [, high, , at] = /q \S+ 0 0 (\S+) (\S+) (\S+) cm \/L1 Do/.exec(file)!.map(Number); expect(at + high).toBeLessThanOrEqual(title - 5);
});
test('a fee note that cannot be shown stops the brochure, and the coach reads which detail', async ({ page }) => { await refused(page, 'brochure', { values: { price_note: 'Call 98765 43210' } }, undefined, unfit('price note')); });
test('words typed in the earlier editor for what the coach teaches stand in no file, so they stop none', async ({ page }) => { const { words } = await brochure(page, SUBJECTS[0], { values: { activity: 'Call 98765 43210' } }); expect(words.join(' ')).not.toContain('98765'); });
for (const kind of ['card', 'creative', 'wa', 'brochure', 'qr'] as const) test(`${kind}: a child whose name is a word of the library stops no file (review P267)`, async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); }); await open(page, SUBJECTS[0], { live: true, childName: 'Confidence' }); await go(page, kind);
  const file = page.waitForEvent('download'); await button(page, 'Share').click(); expect((await file).suggestedFilename()).toMatch(/^coach-plus-/); await expect(page.getByText('Saved to your downloads', { exact: true })).toBeVisible();
});
for (const kind of ['card', 'creative', 'wa', 'brochure'] as const) test(`${kind}: a child with the coach's own first name stops no file (Q280G-NRTY-01)`, async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); }); await open(page, SUBJECTS[0], { live: true, childName: 'Ananya Kumar' }); await go(page, kind);
  const file = page.waitForEvent('download'); await button(page, 'Share').click(); expect((await file).suggestedFilename()).toMatch(/^coach-plus-/); await expect(page.getByText('Saved to your downloads', { exact: true })).toBeVisible();
});
for (const kind of ['card', 'brochure'] as const) test(`${kind}: a name that is a child's and not the one on the page makes no file, and the coach reads that it is the name`, async ({ page }) => { await refused(page, kind, { childName: 'Kabir Sen', accountName: 'Kabir Rao' }, undefined, 'This cannot be shown in public: your name.'); });
test('brochure: a child called like the subject stops the file, and the coach reads that it is what they teach', async ({ page }) => { await refused(page, 'brochure', { childName: 'Drawing Sen' }, undefined, 'This cannot be shown in public: what you teach.'); });
test('a character that cannot be loaded makes no picture, rather than one without the coach', async ({ page }) => {
  await refused(page, 'card', {}, () => page.evaluate(() => { const Real = window.Image, src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!; // before the screen opens, because the file is made then; the screen's own picture is no part of this
    window.Image = function () { const img = new Real(); Object.defineProperty(img, 'src', { set: (v: string) => src.set!.call(img, v.includes('/character-') ? '/library/none.jpg' : v) }); return img; } as never; }));
});

for (const who of SUBJECTS) test(`the Instagram story, ${who.id}: 1080 by 1920, its code opens the page, and the link is copied (V6.5 section 5.3)`, async ({ page, context }, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  await open(page, who, { live: true }); await go(page, 'pubshare'); const waits = page.waitForEvent('download'); await button(page, 'Share on Instagram').click(); const file = await waits, path = info.outputPath(`${who.id}-story.png`); await file.saveAs(path);
  expect(file.suggestedFilename()).toBe('coach-plus-story.png'); await expect(page.getByText('Picture saved. Add it to your story in Instagram.')).toBeVisible();
  const shot = decode(readFileSync(path)), rgba = new Uint8ClampedArray(shot.w * shot.h * 4); for (let i = 0; i < shot.w * shot.h; i++) { rgba.set(shot.rgb.subarray(i * 3, i * 3 + 3), i * 4); rgba[i * 4 + 3] = 255; }
  expect([shot.w, shot.h]).toEqual([1080, 1920]); const link = `https://${HOST}/c/${who.coach}-${who.id}`.toLowerCase(); expect(jsQR(rgba, shot.w, shot.h)?.data).toBe(link); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
});
for (const [kind, files] of [['card', 'coach-plus-card.png'], ['qr', 'coach-plus-qr.png'], ['creative', 'coach-plus-poster.png'], ['wa', 'coach-plus-dp.png+coach-plus-group.png'], ['brochure', 'coach-plus-brochure.pdf']] as const) test(`${kind}: under Safari’s rule the file is ready before the tap, so the share sheet takes it (P316 C1)`, async ({ page }) => {
  let saved = 0; page.on('download', () => { saved++; }); await likeSafari(page); await open(page, SUBJECTS[0], { live: true }); await go(page, kind); await page.waitForTimeout(1500); await slowly(page);
  await button(page, 'Share').click(); await expect(page.getByTestId('v6-share')).toBeVisible(); expect(await page.evaluate(() => (window as any).__did)).toEqual([`share ${files}`]); expect(saved).toBe(0);
});
for (const [kind, ready] of [['card', true], ['qr', true], ['creative', true], ['wa', true], ['brochure', true], ['card', false]] as const) test(`${kind}, ${ready ? 'through the share sheet' : 'saved'}: the page was closed on another phone, so the coach is told and Your page opens (QA-DEF-15014)`, async ({ page }) => {
  if (ready) await likeSafari(page); else await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  await open(page, SUBJECTS[0], { live: true }); await go(page, kind); await page.waitForTimeout(1500);
  await page.evaluate(() => window.fetch('https://example.supabase.co/rest/v1/rpc/unpublish_coach_page', { method: 'POST', body: '{}' })); await slowly(page); // the other phone
  await button(page, 'Share').click(); await expect(page.getByText('Publish your page to get a link to share.', { exact: true })).toBeVisible(); await expect(page.getByTestId('v6-page')).toBeVisible(); await expect(page.getByTestId('v6-share')).toHaveCount(0);
});
