// Usage: node act.mjs <profile> '<json actions>'  ; actions: ["goto",path] ["click",text|{role,name}] ["fill",label,value] ["wait",ms] ["dump",n] ["shot",name] ["buttons"] ["press",key] ["offline",bool] ["vp",w,h]
import { open, shot, dump, buttons, BASE } from './lib.mjs';
const [profile, json, vpw, vph] = process.argv.slice(2);
const { ctx, page, log } = await open(profile, { width: +(vpw || 390), height: +(vph || 844) });
const acts = JSON.parse(json); const t0 = Date.now();
function loc(t) {
  if (typeof t === 'object') { const l = t.role ? page.getByRole(t.role, { name: t.name, exact: !!t.exact }) : t.label ? page.getByLabel(t.label, { exact: !!t.exact }) : page.getByText(t.text, { exact: !!t.exact }); return t.nth != null ? l.nth(t.nth) : (t.last ? l.last() : l.first()); }
  return page.getByRole('button', { name: t }).or(page.getByRole('tab', { name: t })).or(page.getByRole('link', { name: t })).first();
}
try {
  for (const a of acts) {
    const [k, x, y] = a;
    if (k === 'goto') { await page.goto(BASE + (x || '/')); await page.waitForTimeout(3500); }
    else if (k === 'click') { await loc(x).click({ timeout: 12000 }); await page.waitForTimeout(1200); }
    else if (k === 'dbl') { await loc(x).dblclick({ timeout: 12000 }); await page.waitForTimeout(1500); }
    else if (k === 'fill') { const l = typeof x === 'object' ? loc(x) : page.getByLabel(x, { exact: false }).first(); await l.fill(y, { timeout: 12000 }); }
    else if (k === 'login') { await page.goto(BASE); await page.waitForTimeout(3000); if (await page.getByRole('button', { name: 'Sign in', exact: true }).count()) { await page.getByRole('textbox', { name: 'Email address' }).fill(x); await page.getByLabel('Password', { exact: true }).fill(y || 'Fictional Clay Lantern River 2026'); const s0=Date.now(); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.getByRole('tab', { name: 'Schedule' }).or(page.getByRole('button',{name:'Create my workspace'})).or(page.getByRole('button',{name:/Parent|Home/})).first().waitFor({ timeout: 40000 }).catch(()=>{}); console.log('signin-to-workspace', Date.now()-s0, 'ms'); for (let i=0;i<3 && await page.getByRole('button',{name:'Retry',exact:true}).count();i++){ console.log('workspace-load-failed; clicking Retry'); await page.getByRole('button',{name:'Retry',exact:true}).click(); await page.getByRole('tab', { name: 'Schedule' }).waitFor({ timeout: 40000 }).catch(()=>{}); } await page.waitForTimeout(2500); } }
    else if (k === 'wait') await page.waitForTimeout(x);
    else if (k === 'waitText') { const s = Date.now(); await page.getByText(x, { exact: false }).first().waitFor({ timeout: y || 20000 }); console.log('waitText', x, Date.now() - s, 'ms'); }
    else if (k === 'dump') await dump(page, x || 2500);
    else if (k === 'shot') console.log('SHOT', await shot(page, x));
    else if (k === 'buttons') await buttons(page);
    else if (k === 'press') await page.keyboard.press(x);
    else if (k === 'offline') await ctx.setOffline(!!x);
    else if (k === 'reload') { await page.reload(); await page.waitForTimeout(4000); }
    else if (k === 'scroll') { await page.mouse.wheel(0, x || 600); await page.waitForTimeout(500); }
    else if (k === 'labels') { const r = await page.evaluate(() => [...document.querySelectorAll('input,textarea,[role=checkbox],[role=radio],[role=switch],select')].map(e => (e.getAttribute('aria-label') || e.placeholder || e.name || e.tagName) + '=' + (e.value ?? ''))); console.log('INPUTS:', JSON.stringify(r)); }
    else if (k === 'eval') console.log('EVAL', JSON.stringify(await page.evaluate(x)));
  }
} catch (e) { console.log('ERROR', String(e).split('\n')[0]); await shot(page, 'Q26-last-error'); await dump(page, 1500); await buttons(page); }
console.log('elapsed', Date.now() - t0, 'ms');
console.log('LOG', JSON.stringify({ console: log.console.slice(0, 8), failed: log.failed.slice(0, 10), writes: log.requests }));
await ctx.close();
