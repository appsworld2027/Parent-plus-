import {chromium} from 'playwright';
import {load,PW,OUT} from './lib.mjs';
const s=load();const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
try{
const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});const page=await ctx.newPage();
await page.goto(BASE+'/parent',{waitUntil:'networkidle'});
await page.getByLabel(/email/i).first().fill(s.parentA.email);
await page.getByLabel(/password/i).first().fill(PW);
await page.getByRole('button',{name:/^sign in$/i}).first().click();
await page.waitForTimeout(7000);
await page.screenshot({path:OUT+'/evidence/Q80-ADV48-ui-02-home.png'});
console.log(page.url());console.log((await page.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,900));
}finally{await b.close();}
