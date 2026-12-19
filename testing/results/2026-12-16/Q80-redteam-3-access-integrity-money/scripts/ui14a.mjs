import {chromium} from 'playwright';
import {load,PW,OUT} from './lib.mjs';
const s=load();const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const txt=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
try{
const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});const page=await ctx.newPage();
await page.goto(BASE+'/',{waitUntil:'networkidle'});
await page.getByLabel(/email/i).first().fill(s.flagCoach.email);await page.getByLabel(/password/i).first().fill(PW);
await page.getByRole('button',{name:/^sign in$/i}).first().click();await page.waitForTimeout(9000);
console.log((await txt(page)).slice(0,900));await page.screenshot({path:OUT+'/evidence/Q80-ADV14-ui-01-flagon-home.png'});
await page.getByText('☰').first().click().catch(()=>{});await page.waitForTimeout(1200);
console.log((await txt(page)).slice(0,1600));
}finally{await b.close();}
