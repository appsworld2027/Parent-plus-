// V6-WEEK-01 to 16: each of the four pictures on the roadmap band, for each of the four subjects V6 draws, photographed in the prototype and in the app and compared point by point.
// The ordinary picture check (pixels.ts) holds both on the first one; what moves when is in motion.spec.ts.
import { writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { prototype } from './compare';
import { decode, regions } from './pixels';

const KEY = { drawing: 'drawing', phonetics: 'phonetics', gymnastics: 'gym', football: 'football' } as const;
/** Only picture `n` stands there, fully shown and still; no words over it. */
const only = (page: Page, all: string, n: number) => page.addStyleTag({ content: `*{-webkit-text-fill-color:transparent!important}${all}{animation:none!important;transform:none!important;opacity:0!important}${all}:nth-child(${n}){opacity:1!important}` });
const frame = async (page: Page, box: string) => { const b = (await page.locator(box).boundingBox())!; return page.screenshot({ clip: { x: Math.round(b.x), y: Math.round(b.y), width: 160, height: Math.floor(b.height) }, animations: 'allow' }); };
for (const [subject, key] of Object.entries(KEY)) test(`the four week pictures are V6's own, ${subject}`, async ({ page, browser }, info) => {
  await page.goto(`/?v6parts&only=roadmap&subject=${subject}`); await expect(page.locator('[data-testid=v6-weeks] > * image')).toHaveCount(4); await page.waitForLoadState('networkidle');
  const v6 = await prototype(browser, 'today', { state: `S.exp='${key}';setStage(3)` }), seen = new Set<string>();
  for (let n = 1; n <= 4; n++) {
    const a = await only(v6, '#p1 .rm .s', n), b = await only(page, '[data-testid=v6-weeks] > *', n), want = await frame(v6, '#p1 .rm'), got = await frame(page, '[data-testid=v6-weeks]');
    writeFileSync(info.outputPath(`week-${n}-v6.png`), want); writeFileSync(info.outputPath(`week-${n}-app.png`), got);
    expect(regions(decode(want), decode(got)), `week ${n}`).toEqual([]); seen.add(want.toString('base64'));
    await a.evaluate(e => (e as Element).remove()); await b.evaluate(e => (e as Element).remove());
  }
  expect(seen.size, 'four different pictures were compared').toBe(4); await v6.close();
});
