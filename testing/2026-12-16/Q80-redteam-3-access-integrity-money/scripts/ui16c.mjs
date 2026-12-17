import {chromium} from 'playwright';
import fs from 'fs';
import {load,PW,OUT,row,short} from './lib.mjs';
const s=load();const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
async function session(email,id){
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:1280,height:900}});const page=await ctx.newPage();
 await page.goto(BASE+'/',{waitUntil:'networkidle'});
 await page.getByLabel(/email/i).first().fill(email);await page.getByLabel(/password/i).first().fill(PW);
 await page.getByRole('button',{name:/^sign in$/i}).first().click();await page.waitForTimeout(8000);
 return {b,page};
}
const txt=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
const out={};
let {b,page}=await session(s.adminStaff.email);
try{
 await page.getByText('☰').first().click();await page.waitForTimeout(1000);
 await page.getByText('Staff and roles').first().click();await page.waitForTimeout(4000);
 out.staff=(await txt(page)).slice(0,1500);
 await page.screenshot({path:OUT+'/evidence/Q80-ADV16-ui-03-admin-staff.png'});
 out.staffButtons=await page.getByRole('button').allInnerTexts();
 out.staffInputs=await page.locator('input').count();
 // settings
 await page.getByText('☰').first().click().catch(()=>{});await page.waitForTimeout(800);
 await page.getByText('Settings and account').first().click();await page.waitForTimeout(4000);
 out.settings=(await txt(page)).slice(0,2500);
 await page.screenshot({path:OUT+'/evidence/Q80-ADV16-ui-04-admin-settings.png',fullPage:true});
}catch(e){out.err=e.message.slice(0,200);}finally{await b.close();}
// url deep links
({b,page}=await session(s.adminStaff.email));
try{ out.deep={};for(const p of ['/staff','/settings','/account','/staff/edit','/academy/close','/settings/closure']){const r=await page.goto(BASE+p,{waitUntil:'networkidle'});await page.waitForTimeout(3000);out.deep[p]={status:r&&r.status(),text:(await txt(page)).slice(0,160)};}}catch(e){out.err2=e.message.slice(0,200);}finally{await b.close();}
fs.writeFileSync(OUT+'/evidence/ui16c_result.json',JSON.stringify(out,null,1));
console.log(JSON.stringify(out,null,1).slice(0,5000));
