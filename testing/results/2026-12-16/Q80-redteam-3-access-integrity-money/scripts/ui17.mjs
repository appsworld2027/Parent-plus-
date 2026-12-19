import {chromium} from 'playwright';
import fs from 'fs';
import {load,PW,OUT,row,rpc,signin} from './lib.mjs';
const s=load();const A=s.ownerA;const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
const g=await rpc('grant_staff_role',{target_academy:A.academy,email_in:s.coachStaff.email,role_in:'coach',batches_in:[A.batch]},A.token);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const out={grant:g.status};
const txt=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
try{
 const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});const page=await ctx.newPage();
 await page.goto(BASE+'/',{waitUntil:'networkidle'});
 await page.getByLabel(/email/i).first().fill(s.coachStaff.email);await page.getByLabel(/password/i).first().fill(PW);
 await page.getByRole('button',{name:/^sign in$/i}).first().click();await page.waitForTimeout(8000);
 out.before=(await txt(page)).slice(0,500);await page.screenshot({path:OUT+'/evidence/Q80-ADV17-ui-01-before.png'});
 const st={id:g.body};
 const rv=await rpc('revoke_staff_role',{target_id:st.id},A.token);out.revoke=rv.status;
 // stale open tab: navigate within the app without reload
 await page.getByText('Students').first().click().catch(e=>out.clickErr=e.message.slice(0,80));await page.waitForTimeout(4000);
 out.staleTabStudents=(await txt(page)).slice(0,700);await page.screenshot({path:OUT+'/evidence/Q80-ADV17-ui-02-stale-students.png'});
 await page.getByText('Fees').last().click().catch(()=>{});await page.waitForTimeout(3000);out.staleTabFees=(await txt(page)).slice(0,500);
 await page.reload({waitUntil:'networkidle'});await page.waitForTimeout(6000);
 out.afterReload=(await txt(page)).slice(0,700);await page.screenshot({path:OUT+'/evidence/Q80-ADV17-ui-03-after-reload.png'});
}catch(e){out.err=e.message.slice(0,200);}finally{await b.close();}
fs.writeFileSync(OUT+'/evidence/ui17_result.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
