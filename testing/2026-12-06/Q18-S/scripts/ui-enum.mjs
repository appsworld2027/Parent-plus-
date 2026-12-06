import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
import { load, client } from './lib.mjs'; import fs from 'node:fs';
const B='https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app', SS='/home/claude/qa-q28/testing/2026-12-06/Q18-S/screenshots/';
const s=load(); const out={}; const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
await p.goto(B,{waitUntil:'networkidle'}); await p.getByText('Sign up as a Coach',{exact:true}).click(); await p.waitForTimeout(800);
await p.locator('input').first().fill(s.emails.ownerX); const pw=p.locator('input[type=password]'); await pw.nth(0).fill('Tulip-lantern-orbit-q28'); await pw.nth(1).fill('Tulip-lantern-orbit-q28');
await p.getByRole('button',{name:'Create account'}).click(); await p.waitForTimeout(4000);
out.signup_existing=(await p.locator('body').innerText()).slice(0,400); await p.screenshot({path:SS+'login-signup-password-rules-X-023--existing-email.png'});
await p.goto(B,{waitUntil:'networkidle'}); await p.locator('input').first().fill(s.emails.ownerX); await p.locator('input[type=password]').first().fill('Wrong-password-q28-zz');
await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(3000); out.signin_wrong_existing=(await p.locator('body').innerText()).match(/[^\n]*(password|incorrect|match|could not)[^\n]*/i)?.[0]; await p.screenshot({path:SS+'login-signin-verification-X-022--wrong-existing.png'});
await p.locator('input').first().fill('qa-q28-0409-nobody@example.test'); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(3000); out.signin_wrong_missing=(await p.locator('body').innerText()).match(/[^\n]*(password|incorrect|match|could not)[^\n]*/i)?.[0]; await p.screenshot({path:SS+'login-signin-verification-X-022--wrong-missing.png'});
// 35 more wrong attempts on own account via API to look for a rate limit
const c=client(); const codes=[]; for(let i=0;i<35;i++){ const r=await c.auth.signInWithPassword({email:s.emails.ownerY,password:'Wrong-q28-'+i}); codes.push(r.error?.status); }
out.bruteforce_35_more=codes.join(',');
await p.locator('input').first().fill(s.emails.ownerY); await p.locator('input[type=password]').first().fill('Wrong-password-q28-yy'); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(3000);
out.ui_after_50=(await p.locator('body').innerText()).match(/[^\n]*(password|incorrect|many|try again|wait)[^\n]*/i)?.[0]; await p.screenshot({path:SS+'login-signin-verification-X-023--after-50-wrong.png'});
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1)); await b.close();
