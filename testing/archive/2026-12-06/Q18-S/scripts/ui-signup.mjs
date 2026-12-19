import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const B='https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
const SS='/home/claude/qa-q28/testing/2026-12-06/Q18-S/screenshots/';
const [role,email,academy,owner]=process.argv.slice(2); const PW=process.env.Q28_PW;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:390,height:844}});
const reqs=[]; p.on('request',r=>{ if(r.url().includes('supabase.co')) reqs.push(r.method()+' '+r.url().replace(/\?.*/,'')); });
const cons=[]; p.on('console',m=>{ if(m.type()==='error') cons.push(m.text().slice(0,200)); });
await p.goto(B,{waitUntil:'networkidle'});
await p.getByText(role==='parent'?'Sign up as a Parent':'Sign up as a Coach',{exact:true}).click();
await p.waitForTimeout(800);
const tag=role==='parent'?'parent':'coach';
console.log('SIGNUP SCREEN:',(await p.locator('body').innerText()).slice(0,700));
const inputs=p.locator('input'); console.log('inputs',await inputs.count());
const pw=p.locator('input[type=password]');
await p.locator('input').first().fill(email);
if (role!=='parent' && process.env.S01) {
  // S-01 step 1: 14 characters
  await pw.nth(0).fill('short-pass-14c'); if(await pw.count()>1) await pw.nth(1).fill('short-pass-14c');
  const before=reqs.length; await p.getByRole('button',{name:'Create account'}).click(); await p.waitForTimeout(1200);
  await p.screenshot({path:SS+'login-signup-password-rules-S01--14chars-refused.png'});
  console.log('S01 14c msg:', (await p.locator('body').innerText()).match(/[^\n]*15 characters[^\n]*/)?.[0], 'new supabase reqs', reqs.length-before);
  // mismatch
  await pw.nth(0).fill('Tulip-lantern-orbit'); if(await pw.count()>1) await pw.nth(1).fill('Tulip-lantern-orbiX');
  const b2=reqs.length; await p.getByRole('button',{name:'Create account'}).click(); await p.waitForTimeout(1200);
  await p.screenshot({path:SS+'login-signup-password-rules-S01--mismatch-refused.png'});
  console.log('S01 mismatch msg:', (await p.locator('body').innerText()).match(/[^\n]*match[^\n]*/)?.[0], 'reqs', reqs.length-b2);
  // leaked-type password
  await pw.nth(0).fill('my-password-is-long'); if(await pw.count()>1) await pw.nth(1).fill('my-password-is-long');
  await p.screenshot({path:SS+'login-signup-password-rules-S01--leaked-word-before.png'});
  console.log('(leaked-word not submitted: would create an account if accepted; checked via API with throwaway email)');
}
await pw.nth(0).fill(PW); if(await pw.count()>1) await pw.nth(1).fill(PW);
await p.screenshot({path:SS+`q28-setup-${tag}--signup-before.png`});
await p.getByRole('button',{name:'Create account'}).click(); await p.waitForTimeout(4000);
await p.screenshot({path:SS+`q28-setup-${tag}--signup-after.png`});
console.log('AFTER:',(await p.locator('body').innerText()).slice(0,800));
console.log('URL after', p.url());
console.log('localStorage keys', await p.evaluate(()=>Object.keys(localStorage)));
console.log('reqs',reqs.slice(-8)); console.log('console errors',cons);
await b.close();
