// V6.6 4.6: what leaves the phone is a new JPEG of at most 1080 points, made from the points alone. A test JPEG that carries a place, a time and a phone's name goes in; none of it comes out. The real jpeg.ts runs in a real browser; the picture is drawn, no photograph.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import ts from 'typescript';
import { CLASS_REVIEW_LIMITS } from '../../src/contracts/classReview';

const code = ts.transpileModule(readFileSync('src/v6/picture/jpeg.ts', 'utf8').replace(/^import .*$/gm, ''), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText.replace(/^export /gm, '');
test('drawn again: small, and without place, time or phone', async ({ page }) => {
  await page.goto('about:blank');
  const run = (w: number, h: number) => page.evaluate(async ([code, limits, w, h]) => {
    const { drawPicture } = new Function('CLASS_REVIEW_LIMITS', `const exports = {}; ${code}; return { drawPicture };`)(limits) as { drawPicture: (g: object) => Promise<{ bytes: Uint8Array; url: string } | null> };
    const c = document.createElement('canvas'); c.width = w as number; c.height = h as number; const pen = c.getContext('2d')!; pen.fillStyle = '#3a7'; pen.fillRect(0, 0, c.width, c.height); pen.fillStyle = '#fc3'; pen.fillRect(c.width / 4, c.height / 4, c.width / 2, c.height / 2);
    const plain = new Uint8Array(await (await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.9)))!.arrayBuffer()), note = new TextEncoder().encode('Exif\0\0GPSLatitude 19.0760 GPSLongitude 72.8777 2026:12:23 16:20:11 FICTIONAL-PHONE');
    const with_ = new Uint8Array([...plain.slice(0, 2), 0xff, 0xe1, (note.length + 2) >> 8, (note.length + 2) & 255, ...note, ...plain.slice(2)]), has = (b: Uint8Array) => ['Exif', 'GPS', '2026:12', 'FICTIONAL'].filter(x => new TextDecoder('latin1').decode(b).includes(x));
    const image = await createImageBitmap(new Blob([with_], { type: 'image/jpeg' })), out = (await drawPicture({ image, width: image.width, height: image.height }))!, back = await createImageBitmap(new Blob([out.bytes as BlobPart], { type: 'image/jpeg' }));
    const see = document.createElement('canvas'); see.width = back.width; see.height = back.height; const p = see.getContext('2d')!; p.drawImage(back, 0, 0); return { before: has(with_), after: has(out.bytes), size: [back.width, back.height], start: [...out.bytes.slice(0, 2)], middle: [...p.getImageData(back.width / 2, back.height / 2, 1, 1).data], url: out.url.startsWith('blob:') };
  }, [code, CLASS_REVIEW_LIMITS, w, h] as const);
  const wide = await run(3000, 2000); expect(wide).toMatchObject({ before: ['Exif', 'GPS', '2026:12', 'FICTIONAL'], after: [], size: [1080, 720], start: [255, 216], url: true }); expect(wide.middle[0]).toBeGreaterThan(200); expect(wide.middle[2]).toBeLessThan(110);
  expect((await run(1500, 3000)).size).toEqual([540, 1080]); expect((await run(400, 300)).size).toEqual([400, 300]);
});
test('it does not wait for a quiet moment of the phone: canvas.toBlob does, and then the tap seems to do nothing', async ({ page }) => {
  await page.goto('about:blank'); const ran = await page.evaluate(async ([code, limits]) => {
    const { drawPicture } = new Function('CLASS_REVIEW_LIMITS', `const exports = {}; ${code}; return { drawPicture };`)(limits) as { drawPicture: (g: object) => Promise<{ bytes: Uint8Array } | null> };
    let quiet = 0; HTMLCanvasElement.prototype.toBlob = function () { quiet++; }; const c = document.createElement('canvas'); c.width = 800; c.height = 600; c.getContext('2d')!.fillRect(0, 0, 400, 300); // a phone that is never quiet
    const out = await Promise.race([drawPicture({ image: c, width: 800, height: 600 }), new Promise<'nothing'>(r => setTimeout(() => r('nothing'), 1500))]); return { quiet, start: out && out !== 'nothing' ? [...out.bytes.slice(0, 2)] : out };
  }, [code, CLASS_REVIEW_LIMITS] as const); expect(ran).toEqual({ quiet: 0, start: [255, 216] });
});
