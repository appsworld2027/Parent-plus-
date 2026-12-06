import { launch, SHOTS, note } from './lib.mjs';
import path from 'node:path';
const b = await launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('file://' + path.resolve(SHOTS, '../../../../founders/prototypes/Parent_Plus_Aurora.html')); await p.waitForTimeout(3000);
await p.screenshot({ path: path.join(SHOTS, 'Q16-AURORA--01-first-screen.png') });
note('aurora', (await p.locator('body').innerText()).slice(0, 1200).replace(/\n/g, ' | '));
const navs = await p.locator('#nav-root button, #nav-root [role=button]').allInnerTexts(); note('nav', navs.join(' / '));
for (const n of navs.slice(0, 5)) { try { await p.locator('#nav-root').getByText(n.trim(), { exact: true }).first().click(); await p.waitForTimeout(800); await p.screenshot({ path: path.join(SHOTS, `Q16-AURORA--nav-${n.trim().toLowerCase().replace(/\W+/g, '')}.png`) }); note('aurora-' + n.trim(), (await p.locator('#screen-scroll').innerText()).slice(0, 700).replace(/\n/g, ' | ')); } catch (e) { note('nav-err', n + String(e).slice(0, 100)); } }
await b.close();
