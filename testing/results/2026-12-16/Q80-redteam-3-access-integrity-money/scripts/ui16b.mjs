import {chromium} from 'playwright';
import {load,PW,OUT} from './lib.mjs';
const s=load();const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
try{
const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:1280,height:900}});const page=await ctx.newPage();
await page.goto(BASE+'/',{waitUntil:'networkidle'});
await page.getByLabel(/email/i).first().fill(s.adminStaff.email);await page.getByLabel(/password/i).first().fill(PW);
await page.getByRole('button',{name:/^sign in$/i}).first().click();await page.waitForTimeout(8000);
await page.getByText('☰').first().click();await page.waitForTimeout(1500);
console.log((await page.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,1500));
await page.screenshot({path:OUT+'/evidence/Q80-ADV16-ui-02-menu.png'});
}finally{await b.close();}
