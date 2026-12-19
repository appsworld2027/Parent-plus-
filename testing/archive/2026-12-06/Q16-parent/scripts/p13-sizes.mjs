import { BASE, state, save, launch, page, shot, note, flush, overflowX } from './lib.mjs';
const b = await launch(); const out = {};
for (const vp of [[320, 568], [390, 844], [768, 1024], [1440, 900], [844, 390]]) {
  const p = await page(b, { width: vp[0], height: vp[1] }); const tag = vp.join('x');
  try {
    await p.goto(BASE + '/parent', { waitUntil: 'networkidle' });
    await p.getByLabel('Email address', { exact: true }).fill(state.parentA); await p.getByLabel('Password', { exact: true }).fill(state.pw); await p.getByRole('button', { name: 'Sign in', exact: true }).click();
    await p.getByRole('tab', { name: 'Choose child ' + state.childA, exact: true }).click({ timeout: 30000 }); await p.waitForTimeout(2000);
    const ox = await overflowX(p); await shot(p, 'core-parent-workspace-X-025', `${tag}-home`);
    // child sheet save reachable?
    await p.getByRole('button', { name: 'Add a child', exact: true }).click(); await p.getByRole('heading', { name: 'Child details' }).waitFor();
    const r1 = await p.getByRole('button', { name: 'Save child', exact: true }).evaluate(e => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; });
    await p.waitForTimeout(300); await shot(p, 'core-parent-workspace-X-025', `${tag}-child-sheet-after-scroll`);
    await p.getByRole('button', { name: 'Close Parent form', exact: true }).click(); await p.waitForTimeout(400);
    // connect sheet request button reachable
    await p.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await p.getByRole('button', { name: 'Connect a coach', exact: true }).click(); await p.waitForTimeout(500);
    const r2 = await p.getByRole('button', { name: 'Review coach invitation', exact: true }).evaluate(e => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; });
    await shot(p, 'core-parent-identity-X-027', `${tag}-connect-sheet-after-scroll`);
    out[tag] = { overflowX: ox, saveChildReachable: r1, reviewInviteReachable: r2 };
  } catch (e) { out[tag] = { error: String(e).split('\n')[0].slice(0, 200) }; await shot(p, 'core-parent-workspace-X-025', `${tag}-error`); }
  note('size', tag + ' ' + JSON.stringify(out[tag])); await p.close();
}
state.sizes = out; save(); flush('p13'); await b.close();
