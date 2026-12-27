// P326: the locked prototype V6.5 at other phone sizes, for what is a rule and what is only the app: Your page is ready, Share your page. Pictures and places only.
import { test } from '@playwright/test';
import { say, OUT } from './kit';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
const face = (w: number, f: string) => `@font-face{font-family:'Plus Jakarta Sans';font-weight:${w};src:url(data:font/ttf;base64,${readFileSync(resolve('assets/fonts', f)).toString('base64')})}`;
const FONTS = [[400, '400Regular'], [500, '500Medium'], [600, '600SemiBold'], [700, '700Bold'], [800, '800ExtraBold']].map(([w, n]) => face(w as number, `PlusJakartaSans_${n}.ttf`)).join('');
for (const route of ['profprev', 'pubshare']) for (const [w, h] of [[320, 640], [360, 640], [390, 812]]) for (const sub of ['drawing', 'football']) test(`${route} ${sub} ${w}x${h}`, async ({ browser }) => {
  const p = await browser.newPage({ viewport: { width: 1200, height: 1000 } }); await p.route(/^https?:/, r => r.abort()); await p.goto(`file://${resolve('docs/product/coach-v6/prototype/coach-plus-v6.html')}`);
  await p.addStyleTag({ content: `${FONTS} #p1{width:${w}px!important;height:${h}px!important;border:0!important;border-radius:0!important;max-width:none!important;padding:0!important}` }); await p.evaluate(`S.fr=false;S.exp='${sub}';S.sessions=parseWeek(E().sample);L[1]={route:'${route}',stack:[]};render()`); await p.waitForTimeout(900); await p.evaluate(() => (window as any).refit?.()); await p.waitForTimeout(400);
  say(`proto ${route} ${sub} ${w}x${h}`, await p.evaluate(() => { const o = document.querySelector('#p1')!.getBoundingClientRect(); return [o.width, o.height, ...[...document.querySelectorAll('#p1 *')].filter(e => e.childElementCount === 0 && /Scan QR|One tap|Looks good|Edit my|How your post|Copy page|Back to Today|Nothing is posted|Join /.test(e.textContent!)).map(e => { const r = e.getBoundingClientRect(); return `${e.textContent!.trim().slice(0, 24)} ${Math.round(r.top - o.top)}-${Math.round(r.bottom - o.top)}`; })]; })); await p.locator('#p1').screenshot({ path: `${OUT}/shots/proto-${route}-${sub}-${w}x${h}.png` }); await p.close(); });
