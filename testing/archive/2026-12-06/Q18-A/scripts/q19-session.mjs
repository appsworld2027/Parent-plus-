// Q19 lane A1 session stability: toast lifetime (QA-DEF-1102), reload keeps session, second tab, SS-11 two coaches in two tabs, global sign-out effect.
import { open, shot, text, signIn, emailFor, BASE } from './lib.mjs';
const W = +(process.env.W || 390), H = +(process.env.H || 844);
const { browser, ctx, page, log } = await open({ width: W, height: H });
const t0 = Date.now();
await page.goto(BASE); await page.getByLabel('Email address').fill(emailFor('a1')); await page.getByLabel('Password', { exact: true }).fill(process.env.Q19_PW);
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
const seen = [];
for (let i = 0; i < 24; i++) { await page.waitForTimeout(500); const b = await text(page); seen.push(`${(i + 1) * 0.5}s toast=${/✓ Signed in/.test(b)} opening=${/Opening your workspace/.test(b)} today=${/Good (morning|afternoon|evening)/.test(b)} setup=${/Set up your workspace/.test(b)}`); if (i === 5) await shot(page, `login-session-stability-X-032`, `01-toast-3s-${W}`); }
console.log(seen.filter((s, i) => i % 2 === 1).join('\n'));
await shot(page, `coach-v3-nav-today-X-001`, `02-today-${W}`);
const r0 = Date.now(); await page.reload(); const rs = [];
for (let i = 0; i < 16; i++) { await page.waitForTimeout(500); const b = await text(page); rs.push(/Welcome back\./.test(b) ? 'signin' : /Good (morning|afternoon|evening)/.test(b) ? 'today' : /Set up your workspace/.test(b) ? 'SETUP' : b.slice(0, 40)); }
console.log('RELOAD sequence', rs.join(','), Date.now() - r0); await shot(page, 'login-session-stability-X-024', `01-after-reload-${W}`);
const p2 = await ctx.newPage(); await p2.goto(BASE); await p2.waitForTimeout(5000);
console.log('SECOND TAB', (await text(p2)).slice(0, 80)); await p2.screenshot({ path: `../screenshots/login-session-stability-X-027--01-second-tab-${W}.png` });
// SS-11: second tab signs in as coach c1; first tab must stay a1
await p2.getByLabel('Email address').fill(emailFor('c1')); await p2.getByLabel('Password', { exact: true }).fill(process.env.Q19_PW);
await p2.getByRole('button', { name: 'Sign in', exact: true }).click(); await p2.waitForTimeout(6000);
console.log('TAB2 academy', ((await text(p2)).match(/Q19 Fictional Studio \w+/) || [])[0]);
await page.bringToFront(); await page.getByRole('tab', { name: /Schedule/ }).first().click(); await page.waitForTimeout(3000);
console.log('TAB1 academy after tab2 sign-in', ((await text(page)).match(/Q19 Fictional Studio \w+/) || [])[0], 'class', ((await text(page)).match(/Q19 \w+ Class/) || [])[0]);
await page.reload(); await page.waitForTimeout(6000);
console.log('TAB1 after reload', ((await text(page)).match(/Q19 Fictional Studio \w+/) || ['signed out?'])[0]); await shot(page, 'login-session-stability-X-027', `02-tab1-after-tab2-signin-${W}`);
console.log('console', log.console.filter(c => !/lock/.test(c)).slice(0, 5), 'failed', log.failed, 'pageerror', log.pageerror);
await browser.close();
