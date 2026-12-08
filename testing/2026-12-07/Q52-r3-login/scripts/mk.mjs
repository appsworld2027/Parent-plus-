// Create a fictional account through app sign-up. usage: node mk.mjs <role> <coach|parent> ; stores pw + storageState in creds dir (outside repo)
import * as L from './lib.mjs';
const [role,app]=process.argv.slice(2); const a=L.acct(); const pw=L.newPw();
const {browser,ctx,page}=await L.open();
await page.goto(L.BASE+(app==='parent'?'/parent':''),{waitUntil:'networkidle'});
await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(600);
await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(role));
await page.getByLabel('Password',{exact:true}).fill(pw); await page.getByLabel('Confirm password',{exact:true}).fill(pw);
await page.getByRole('button',{name:'Create account',exact:true}).click();
await page.waitForTimeout(6000);
console.log((await L.text(page,900)).replace(/\n+/g,' | '));
a[role]={pw,app}; L.saveAcct(a);
await ctx.storageState({path:L.CRED+role+'.json'}); 
await L.shot(page,'recon',`03-after-signup-${role}`);
await browser.close();
