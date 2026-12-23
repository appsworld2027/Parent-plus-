// The comparison itself (lock 4): it must catch a missing, moved, resized or recoloured control, however the control is built.
import { expect, test, type Page } from '@playwright/test';
import { differences, measure } from './compare';

const at = 'position:absolute;left:10px;width:100px;height:30px;padding:0;margin:0;';
const box = (inner: string) => `<div id="r" style="position:relative;width:390px;height:400px">${inner}</div>`;
// The prototype builds these as buttons; the app builds them as checkboxes and radios.
const WANT = box(`<button style="${at}top:10px;background:#8fe3c4;border:1px solid #3abeff;border-radius:999px" aria-label="Drawing"></button>
  <button style="${at}top:60px;background:#08121c;border:0" aria-label="Female"></button>`);
const app = (first = '', second = '') => box(`<div role="checkbox" aria-label="Drawing" style="box-sizing:border-box;${at}top:10px;background:#8fe3c4;border:1px solid #3abeff;border-radius:15px;${first}"></div>
  <input type="radio" aria-label="Female" style="appearance:none;${at}top:60px;background:#08121c;border:0;${second}">`);
async function diff(page: Page, got: string) {
  await page.setContent(WANT); const want = await measure(page, '#r');
  await page.setContent(got); return differences(want, await measure(page, '#r'));
}

test('checkbox and radio controls are measured as buttons, and a true copy passes', async ({ page }) => {
  expect(await diff(page, app())).toEqual([]);
});
for (const [what, got, says] of [
  ['missing', box(''), 'missing button "Drawing"'],
  ['moved', app('left:14px'), '"Drawing" x'],
  ['resized', app('', 'height:40px'), '"Female" h'],
  ['recoloured', app('', 'background:#112233'), '"Female" background'],
  ['another corner radius', app('border-radius:4px'), '"Drawing" corner'],
  ['another border colour', app('border-color:#ff0000'), '"Drawing" border'],
  ['a border that V6 does not have', app('', 'border:1px solid #ffffff'), '"Female" border'],
  ['extra', app().replace(/<\/div>$/, '<div role="radio" aria-label="Male" style="width:10px;height:10px"></div></div>'), 'not in V6'],
] as const) {
  test(`catches a control that is ${what}`, async ({ page }) => {
    expect((await diff(page, got)).join('\n')).toContain(says);
  });
}

// Review P266: each of these once compared as "no difference". Every one is a deliberate sabotage of a true copy and must be caught.
const dot = (rgb: string, w = 8) => `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${w}'><rect width='${w}' height='${w}' fill='${rgb}'/><rect width='${w / 2}' height='${w / 2}' fill='white'/></svg>`;
const line = 'position:absolute;left:10px;width:200px;height:20px;margin:0;font:14px/20px sans-serif;color:#111;';
const PAGE = (o: Partial<Record<'first' | 'second' | 'img' | 'field' | 'over' | 'after' | 'style', string>> = {}) => box(`<style>input::placeholder{color:#777777;font-size:14px}${o.style ?? ''}</style>
  <div style="${line}top:10px;${o.first ?? ''}">First line</div><div style="${line}top:40px;${o.second ?? ''}">Second line</div>
  <img alt="Coach" src="${o.img ?? dot('navy')}" style="position:absolute;left:10px;top:70px;width:60px;height:60px">
  <input aria-label="Name" placeholder="Your name" style="${at}top:140px;border:0">${o.over ?? ''}
  <button role="switch" aria-label="Reminders" style="${at}top:180px;border:0"></button><a href="#x" aria-label="Help" style="display:block;${at}top:220px"></a><div role="tab" aria-label="Week" style="${at}top:260px"></div>${o.after ?? ''}`);
async function sabotage(page: Page, got: string) {
  await page.setContent(PAGE()); const want = await measure(page, '#r');
  await page.setContent(got); return differences(want, await measure(page, '#r')).join('\n');
}
test('a picture painted as a background inside a border and one placed inside a bordered frame are the same picture in the same place', async ({ page }) => {
  const frame = 'position:absolute;left:10px;top:10px;width:100px;height:120px;border:5px solid #20364b;border-bottom-width:0;';
  await page.setContent(box(`<div style="box-sizing:border-box;${frame}background-image:url(&quot;${dot('navy').replace(/'/g, '%27')}&quot;)"></div>`)); const want = await measure(page, '#r');
  await page.setContent(box(`<div style="box-sizing:border-box;${frame}overflow:hidden"><img src="${dot('navy').replace(/'/g, '&#39;')}" style="display:block;width:90px;height:115px"></div>`));
  expect(differences(want, await measure(page, '#r'))).toEqual([]);
});
test('a background scaled to the width is measured as one tile, and a shorter copy of it is still caught', async ({ page }) => {
  const src = dot('navy').replace(/'/g, '%27'), at = 'position:absolute;left:10px;top:10px;width:100px;';
  await page.setContent(box(`<div style="${at}height:120px;background:url(&quot;${src}&quot;) top/100% auto"></div>`)); const want = await measure(page, '#r');
  await page.setContent(box(`<div style="${at}height:100px;overflow:hidden"><img src="${dot('navy').replace(/'/g, '&#39;')}" style="display:block;width:100px;height:100px"></div>`));
  expect(differences(want, await measure(page, '#r'))).toEqual([]);
  await page.setContent(box(`<div style="${at}height:80px;overflow:hidden"><img src="${dot('navy').replace(/'/g, '&#39;')}" style="display:block;width:100px;height:100px"></div>`));
  expect(differences(want, await measure(page, '#r')).join()).toContain(' h: ');
});
test('an icon may sit anywhere in the order, a label around the measured part names nothing inside it, and hidden decoration is left to the eye', async ({ page }) => {
  const row = (inner: string, label = '') => `<div aria-label="${label}"><div id="r" style="position:relative;width:200px;height:100px">${inner}</div></div>`;
  const tick = '<span style="position:absolute;left:0;top:0">✓</span>', words = '<span style="position:absolute;left:30px;top:0">Ready</span>';
  const img = `<img alt="" src="${dot('navy').replace(/'/g, '&#39;')}" style="position:absolute;left:0;top:30px;width:20px;height:20px">`;
  await page.setContent(row(words + tick + img, 'The prototype phone')); const want = await measure(page, '#r');
  await page.setContent(row(tick + words + img + `<div aria-hidden="true">${img}</div>`)); expect(differences(want, await measure(page, '#r'))).toEqual([]);
});
test('words after a bold value in the same box are read after it', async ({ page }) => {
  await page.setContent(box('<div><b style="display:block">Mon, Wed</b>3 batches</div>')); const want = await measure(page, '#r');
  await page.setContent(box('<div><b style="display:block">Mon, Wed</b><span style="display:block;font-weight:400">3 batches</span></div>'));
  expect(differences(want, await measure(page, '#r')).join()).not.toContain('reading order');
});
test('a true copy of words, a picture, a field, a switch, a link and a tab passes', async ({ page }) => {
  expect(await sabotage(page, PAGE())).toBe('');
  // The same picture served at another size is still the same picture.
  expect(await sabotage(page, PAGE({ img: dot('navy', 64) }))).toBe('');
});
for (const [what, got, says] of [
  ['a switch is gone', PAGE().replace('role="switch" aria-label="Reminders"', 'aria-hidden="true" style="display:none"'), 'missing button "Reminders"'],
  ['a link is gone', PAGE().replace(/<a href="#x"[^>]*><\/a>/, ''), 'missing button "Help"'],
  ['a tab is gone', PAGE().replace(/<div role="tab"[^>]*><\/div>/, ''), 'missing button "Week"'],
  ['another picture is shown', PAGE({ img: dot('maroon') }), '"Coach" picture'],
  ['the picture is hidden from screen readers only in the app', PAGE().replace('<img alt="Coach"', '<img aria-hidden="true" alt="Coach"'), 'missing picture "Coach"'],
  ['the picture is gone', PAGE().replace(/<img[^>]*>/, ''), 'missing picture "Coach"'],
  ['the picture is another size', PAGE({ style: 'img{width:40px!important}' }), '"Coach" w'],
  ['the picture does not load', PAGE({ img: 'data:image/png;base64,AAAA' }), '"Coach" picture did not load'],
  ['words are covered', PAGE({ over: '<div style="position:absolute;left:0;top:8px;width:220px;height:24px;background:#fff"></div>' }), '"First line" is covered or cut off'],
  ['words are covered by something that lets taps through', PAGE({ over: '<div style="position:absolute;left:0;top:8px;width:220px;height:24px;background:#fff;pointer-events:none"></div>' }), '"First line" is covered or cut off'],
  ['words are cut off', PAGE({ first: 'width:30px;overflow:hidden;white-space:nowrap' }), '"First line" is covered or cut off'],
  ['the reading order is swapped', PAGE().replace(/(<div style="[^"]*top:10px;">First line<\/div>)(<div style="[^"]*top:40px;">Second line<\/div>)/, '$2$1'), 'reading order'],
  ['words are faded', PAGE({ first: 'opacity:0.6' }), '"First line" opacity'],
  ['the placeholder has another colour', PAGE({ style: 'input::placeholder{color:#cc0000}' }), '"Your name" placeholder colour'],
  ['the placeholder has another size', PAGE({ style: 'input::placeholder{font-size:11px}' }), '"Your name" placeholder size'],
  ['words are in italics', PAGE({ first: 'font-style:italic' }), '"First line" italic'],
  ['words are underlined', PAGE({ first: 'text-decoration:underline' }), '"First line" underline'],
] as const) {
  test(`catches: ${what}`, async ({ page }) => { expect(await sabotage(page, got)).toContain(says); });
}

// P267 and P269: 256.2 - 254.2 is 2.0000000000000284 to a computer. Exactly the limit passes; a tenth over does not.
test('a difference of exactly the limit passes and a tenth more fails', () => {
  const item = (y: number, radius: number) => [{ kind: 'button' as const, text: 'Go', x: 0, y, w: 10, h: 10, color: '', size: 0, weight: 0, radius }];
  expect(256.2 - 254.2).toBeGreaterThan(2);
  expect(differences(item(254.2, 254.2), item(256.2, 256.2))).toEqual([]);
  expect(differences(item(254.2, 8), item(256.3, 8)).join()).toContain('"Go" y');
  expect(differences(item(8, 254.2), item(8, 256.3)).join()).toContain('corner radius');
});
