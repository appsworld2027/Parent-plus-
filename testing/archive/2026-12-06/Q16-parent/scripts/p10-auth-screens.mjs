import { BASE, state, save, launch, page, shot, note, flush, result, axe, smallTargets, overflowX } from './lib.mjs';
const b = await launch();
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  const p = await page(b, vp); const tag = vp.width;
  for (const u of ['/parent', '/parent/signup']) {
    const t = Date.now(); await p.goto(BASE + u, { waitUntil: 'networkidle' }); const ms = Date.now() - t;
    await shot(p, 'Q16-SCREEN', `${tag}-${u === '/parent' ? 'signin' : 'signup'}`);
    const ax = await axe(p); note('auth-a11y', `${tag} ${u} load ${ms}ms axe ${JSON.stringify(ax.filter(v => ['critical', 'serious'].includes(v.impact)))} small ${JSON.stringify(await smallTargets(p))} ox ${await overflowX(p)}`);
  }
  if (tag === 390) {
    // keyboard-only sign-in
    await p.goto(BASE + '/parent', { waitUntil: 'networkidle' });
    const order = []; for (let i = 0; i < 8; i++) { await p.keyboard.press('Tab'); order.push(await p.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || document.activeElement?.tagName || '').trim().slice(0, 30))); }
    note('tab-order', order.join(' > '));
    await p.getByLabel('Email address', { exact: true }).focus(); await p.keyboard.type(state.parentA); await p.keyboard.press('Tab'); await p.keyboard.type(state.pw); await p.keyboard.press('Enter');
    let ok = false; try { await p.getByRole('tab', { name: /^Choose child/ }).first().waitFor({ timeout: 25000 }); ok = true; } catch {}
    const ev = await shot(p, 'core-parent-workspace-X-022', '01-keyboard-signin');
    // keyboard: open moment sheet with keyboard, Escape closes?
    const log = [];
    if (ok) { await p.getByRole('button', { name: 'Log a family moment', exact: true }).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800); log.push('sheet:' + await p.getByRole('heading', { name: 'Save a little moment' }).count()); const f = await p.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName)); log.push('focus-after-open:' + f); await p.keyboard.press('Escape'); await p.waitForTimeout(800); log.push('after-esc-sheet:' + await p.getByRole('heading', { name: 'Save a little moment' }).count()); log.push('focus-after-close:' + await p.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName))); await shot(p, 'core-parent-workspace-X-022', '02-keyboard-sheet'); }
    state.kbd = { order, ok, log }; save(); note('kbd', JSON.stringify(state.kbd));
  }
  await p.close();
}
flush('p10'); await b.close();
