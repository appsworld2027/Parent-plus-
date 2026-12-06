import path from 'node:path';
import { BASE, SHOTS, state, save, launch, page, note, flush } from './lib.mjs';
const b = await launch(); const out = {};
for (const vp of [[1280, 800], [844, 390]]) {
  const p = await page(b, { width: vp[0], height: vp[1] }); const tag = vp.join('x');
  await p.goto(BASE + '/parent', { waitUntil: 'networkidle' });
  await p.getByLabel('Email address', { exact: true }).fill(state.parentA); await p.getByLabel('Password', { exact: true }).fill(state.pw); await p.getByRole('button', { name: 'Sign in', exact: true }).click();
  await p.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).waitFor({ timeout: 30000 }); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: 'Add a child', exact: true }).click(); await p.getByRole('heading', { name: 'Child details' }).waitFor();
  const btn = p.getByRole('button', { name: 'Save child', exact: true });
  const before = await btn.evaluate(e => Math.round(e.getBoundingClientRect().bottom));
  await p.mouse.move(vp[0] / 2, vp[1] - 60); for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 400); await p.waitForTimeout(150); }
  await p.keyboard.press('PageDown').catch(() => {}); await p.waitForTimeout(400);
  const after = await btn.evaluate(e => Math.round(e.getBoundingClientRect().bottom));
  const scrollY = await p.evaluate(() => scrollY);
  await p.screenshot({ path: path.join(SHOTS, `QA-DEF-502--${tag}-after-wheel.png`) });
  out[tag] = { vh: vp[1], saveBottomBefore: before, saveBottomAfterWheel: after, windowScrollY: scrollY, reachable: after <= vp[1] };
  note('def502', tag + ' ' + JSON.stringify(out[tag])); await p.close();
}
state.def502wheel = out; save(); flush('p14'); await b.close();
