import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
import { signIn, load, save, PW } from './lib.mjs'; import { randomUUID as u } from 'node:crypto'; import fs from 'node:fs';
const B='https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app', SS='/home/claude/qa-q28/testing/2026-12-06/Q18-S/screenshots/';
const s=load(); const out={};
// XSS probe data in X (own data)
const cX=await signIn(s.emails.ownerX); s.xssStudent=s.xssStudent??u();
const XSS=`<img src=x onerror="window.__q28=1">Mira Test<script>window.__q28=2</script>`;
const r=await cX.rpc('save_student_profile',{target_academy:s.academyX,target_student:s.xssStudent,student_name:XSS,age_years:8,guardian_name:'"><svg onload=window.__q28=3>',guardian_email:'qa-q28-0409-guardianm@example.test',guardian_phone:'+91 90000 33333',batch_ids:[s.batchX],student_level:'unassessed'});
out.xss_save=r.error?.message??'saved'; save(s);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
async function session(role,email,shots,{w=390,h=844}={}){
  const ctx=await b.newContext({viewport:{width:w,height:h}}); const p=await ctx.newPage(); const urls=[]; const dialogs=[]; const cons=[];
  p.on('framenavigated',f=>{ if(f===p.mainFrame()) urls.push(f.url()); }); p.on('dialog',d=>{dialogs.push(d.message()); d.dismiss();}); p.on('console',m=>{ if(m.type()==='error') cons.push(m.text().slice(0,160)); });
  await p.goto(B,{waitUntil:'networkidle'});
  await p.locator('input').first().fill(email); await p.locator('input[type=password]').first().fill(PW);
  const t0=Date.now(); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(6000); const signinMs=Date.now()-t0;
  await p.screenshot({path:SS+`${shots}--signed-in.png`,fullPage:false});
  const body=await p.locator('body').innerText();
  const res={role,signinMs,urls:[...new Set(urls)],dialogs,cons:cons.slice(0,5),xssFlag:await p.evaluate(()=>window.__q28??null),
    sessionKeys:await p.evaluate(()=>Object.keys(sessionStorage)), localKeys:await p.evaluate(()=>Object.keys(localStorage)),
    sees:{AcademyX:body.includes('QA Q28 Academy X'),AcademyY:body.includes('QA Q28 Academy Y'),Aarav:body.includes('Aarav'),Kabir:body.includes('Kabir'),Mira:body.includes('Mira'),Zoya:body.includes('Zoya'),Ria:body.includes('Ria'),PRIVATE:body.includes('PRIVATE safety')},
    tokenInUrl:urls.some(x=>/access_token|refresh_token|token=/.test(x))};
  return {ctx,p,res};
}
// 1 owner X (XSS render + Students)
{ const {ctx,p,res}=await session('ownerX',s.emails.ownerX,'q28-ownerX');
  for(const t of ['Students','Schedule','Today']){ const tab=p.getByText(t,{exact:true}).first(); if(await tab.count()){ await tab.click().catch(()=>{}); await p.waitForTimeout(2500); await p.screenshot({path:SS+`q28-ownerX--tab-${t}.png`}); } }
  const bodyS=await p.locator('body').innerText(); res.xssRenderedAsText=bodyS.includes('<img src=x')||bodyS.includes('Mira Test'); res.xssFlagAfter=await p.evaluate(()=>window.__q28??null);
  res.dialogsAfter=res.dialogs.length; await p.screenshot({path:SS+'coach-plus-class-share-X-006--xss-student-name.png'});
  // S-46 sign-out
  const so=p.getByText('Sign out',{exact:true}); const menu=p.getByRole('button',{name:/menu|more/i}).first();
  if(!(await so.count()) && await menu.count()) { await menu.click().catch(()=>{}); await p.waitForTimeout(1000); }
  await p.screenshot({path:SS+'login-signout-change-password-S46--before-signout.png'});
  if(await p.getByText('Sign out',{exact:true}).count()){ await p.getByText('Sign out',{exact:true}).first().click(); await p.waitForTimeout(1500);
    const confirm=p.getByRole('button',{name:/sign out/i}); if(await confirm.count()) { await p.screenshot({path:SS+'login-signout-change-password-S46--warning.png'}); await confirm.last().click(); } await p.waitForTimeout(3000);
    res.afterSignout={sessionKeys:await p.evaluate(()=>Object.keys(sessionStorage)),localKeys:await p.evaluate(()=>Object.keys(localStorage)),text:(await p.locator('body').innerText()).slice(0,120)};
    await p.screenshot({path:SS+'login-signout-change-password-S46--after-signout.png'});
    await p.goBack().catch(()=>{}); await p.waitForTimeout(2500); res.afterBack=(await p.locator('body').innerText()).slice(0,160); await p.screenshot({path:SS+'login-signout-change-password-S46--after-back.png'});
    await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(2000); res.afterReload=(await p.locator('body').innerText()).slice(0,160); await p.screenshot({path:SS+'login-signout-change-password-S46--after-reload.png'});
  } else res.afterSignout='Sign out control not found';
  out.ownerX=res; await ctx.close(); }
// 2 owner Y must not see X
{ const {ctx,p,res}=await session('ownerY',s.emails.ownerY,'login-academy-isolation-Q7-001');
  for(const t of ['Students','Schedule']){ const tab=p.getByText(t,{exact:true}).first(); if(await tab.count()){ await tab.click().catch(()=>{}); await p.waitForTimeout(2500); await p.screenshot({path:SS+`login-academy-isolation-Q7-001--ownerY-${t}.png`}); } }
  const body=await p.locator('body').innerText(); res.seesAfterTabs={AcademyX:body.includes('Academy X'),Aarav:body.includes('Aarav'),Ria:body.includes('Ria'),Mira:body.includes('Mira'),Kabir:body.includes('Kabir')};
  out.ownerY=res; await ctx.close(); }
// 3 assistant X
{ const {ctx,p,res}=await session('asstX',s.emails.asstX,'staff-roles-ST-006'); const body=await p.locator('body').innerText(); res.text=body.slice(0,400);
  res.ownerControls={Fees:/Fees|Money/.test(body),Staff:/Staff|Assistants/.test(body),Settings:/Settings/.test(body)}; out.asstX=res; await ctx.close(); }
// 4 parent E (unlinked) + coach address
{ const {ctx,p,res}=await session('parentE',s.emails.parentE,'coach-plus-class-share-X-009'); 
  await p.goto(B+'/coach',{waitUntil:'networkidle'}); await p.waitForTimeout(4000); await p.screenshot({path:SS+'coach-plus-class-share-X-009--parentE-coach-url.png'});
  const body=await p.locator('body').innerText(); res.coachUrl={text:body.slice(0,300),Aarav:body.includes('Aarav'),Ria:body.includes('Ria'),AcademyX:body.includes('Academy X')}; out.parentE=res; await ctx.close(); }
// 5 parent D (linked to Ria only)
{ const {ctx,p,res}=await session('parentD',s.emails.parentD,'core-feedback-observations-X-033'); for(const t of ['Explore','Home']){ const tab=p.getByText(t,{exact:true}).first(); if(await tab.count()){ await tab.click().catch(()=>{}); await p.waitForTimeout(2500); await p.screenshot({path:SS+`core-feedback-observations-X-033--parentD-${t}.png`}); } }
  const body=await p.locator('body').innerText(); res.seesAfterTabs={Aarav:body.includes('Aarav'),Mira:body.includes('Mira'),PRIVATE:body.includes('PRIVATE'),privateNote:body.includes('private coach note'),Kabir:body.includes('Kabir'),Ria:body.includes('Ria')}; out.parentD=res; await ctx.close(); }
await b.close(); fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1));
