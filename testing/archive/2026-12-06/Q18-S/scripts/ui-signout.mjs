import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
import { load, PW } from './lib.mjs'; import fs from 'node:fs';
const B='https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app', SS='/home/claude/qa-q28/testing/2026-12-06/Q18-S/screenshots/';
const s=load(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}); const out={};
const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
await p.goto(B,{waitUntil:'networkidle'}); await p.locator('input').first().fill(s.emails[process.argv[3]??"ownerX"]); await p.locator('input[type=password]').first().fill(PW);
await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(6000);
const btns=await p.locator('[role=button]').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.innerText).filter(Boolean).slice(0,40)); out.buttons=btns;
const menu=p.locator('[aria-label*="enu" i]').first(); if(await menu.count()){ await menu.click(); await p.waitForTimeout(1200); }
await p.screenshot({path:SS+'login-signout-change-password-S46--menu.png'});
const so=p.getByText('Sign out',{exact:true}).first(); await so.waitFor({timeout:15000}).catch(()=>{}); out.found=await so.count(); out.bodyStart=(await p.locator('body').innerText()).slice(0,200);
if(out.found){ out.before=await p.evaluate(()=>Object.keys(sessionStorage).length); await so.click(); await p.waitForTimeout(1500); await p.screenshot({path:SS+'login-signout-change-password-S46--after-click.png'});
  out.dialogText=(await p.locator('body').innerText()).slice(0,300);
  const c=p.getByText(/^Sign out( anyway)?$/); if(await c.count()>0){ await c.last().click(); await p.waitForTimeout(3000);} 
  out.after={session:await p.evaluate(()=>Object.keys(sessionStorage)),local:await p.evaluate(()=>Object.keys(localStorage)),text:(await p.locator('body').innerText()).slice(0,100)};
  await p.screenshot({path:SS+'login-signout-change-password-S46--after-signout.png'});
  await p.goBack().catch(()=>{}); await p.waitForTimeout(2000); out.back=(await p.locator('body').innerText()).slice(0,100);
  await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(2500); out.reload=(await p.locator('body').innerText()).slice(0,100); await p.screenshot({path:SS+'login-signout-change-password-S46--after-reload.png'}); }
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1)); await b.close();
