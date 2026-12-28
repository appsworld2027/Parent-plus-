// @ts-nocheck -- a small script for the browser console of the prototype
// P351: the locked prototype's own answers to the sentences of sorting.probe.ts, to tell a fault of the app from a rule taken over from the prototype. Usage: node testing/v6/p351/proto.mts
import { createRequire } from 'node:module';
const { chromium } = createRequire('/home/user/Parent-plus-/x.js')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), p = await b.newPage(); p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto('file:///home/user/Parent-plus-/docs/product/coach-v6/prototype/coach-plus-v6.html'); await p.waitForTimeout(1500);
const said = ['K0 needed help with focus.', 'K0 was not shy today.', 'K0 was not nervous at all.', 'K0 never lost focus.', 'K0 did not need help with focus.', 'K0 was not distracted.', 'K0 is no longer shy.', 'K0 was not confident.', 'K0 was brave but K1 needed help with focus.', 'Next time give K0 more paint.', 'K0 hurt a knee.', 'K0 drew. The class sang. He was proud.'];
console.log(JSON.stringify(await p.evaluate((list: string[]) => { const w = globalThis as any; const g = (n: string) => (0, eval)(n); const S = g('S'), kids = S.kids.map((k: string) => String(k).split(' ')[0]); const organise = g('organise'); return { kids, src: String(organise).slice(0, 300), out: list.map(s => { const x = s.replace(/K0/g, kids[0]).replace(/K1/g, kids[1]); try { return [x, organise(x)]; } catch (e) { return [x, String(e)]; } }) }; }, said), null, 0).slice(0, 9000));
await b.close();
