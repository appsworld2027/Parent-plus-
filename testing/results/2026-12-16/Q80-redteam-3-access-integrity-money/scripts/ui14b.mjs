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
await page.getByText('A little look at your coaching world').first().click();await page.waitForTimeout(3000);
console.log((await txt(page)).slice(0,1800));await page.screenshot({path:OUT+'/evidence/Q80-ADV14-ui-02-possibilities.png',fullPage:true});
console.log('buttons',(await page.getByRole('button').allInnerTexts()).join(' / ').slice(0,600));
console.log('inputs',await page.locator('input').count());
}finally{await b.close();}
