import {chromium} from 'playwright';
import fs from 'fs';
import {load,PW,OUT,row} from './lib.mjs';
const s=load();const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
let res={};
try{
const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});
await ctx.addInitScript(()=>{window.__opened=[];const o=window.open;window.open=(u)=>{window.__opened.push(String(u));return null;};});
const page=await ctx.newPage();
await page.goto(BASE+'/parent',{waitUntil:'networkidle'});
await page.getByLabel(/email/i).first().fill(s.parentA.email);await page.getByLabel(/password/i).first().fill(PW);
await page.getByRole('button',{name:/^sign in$/i}).first().click();await page.waitForTimeout(7000);
const btn=page.getByText(/Pay ₹750 by UPI/).first();
res.href=await btn.evaluate(e=>{const a=e.closest('a');return a?a.getAttribute('href'):null;});
const reqs=[];page.on('framenavigated',f=>reqs.push(f.url()));page.on('request',r=>{if(r.url().startsWith('upi:'))reqs.push(r.url());});
await btn.scrollIntoViewIfNeeded();await page.screenshot({path:OUT+'/evidence/Q80-ADV48-ui-03-fees.png'});
await btn.click({noWaitAfter:true}).catch(e=>res.clickErr=e.message.slice(0,100));await page.waitForTimeout(2500);
res.opened=await page.evaluate(()=>window.__opened);res.nav=reqs.filter(u=>u.startsWith('upi')||u!==BASE+'/parent');
await page.screenshot({path:OUT+'/evidence/Q80-ADV48-ui-04-after-click.png'});
res.body=(await page.locator('body').innerText()).replace(/\n+/g,' | ').match(/Fees.{0,300}/)?.[0];
}finally{await b.close();}
console.log(JSON.stringify(res));
fs.writeFileSync(OUT+'/evidence/ui48c_result.json',JSON.stringify(res,null,1));
