import * as H from './h5.mjs';
export default async function({pages,browser,L,log,q}){
  // signed out
  const ctx=await L.newCtx(browser); const p=await ctx.newPage(); const dl=[];
  for(const path of ['/schedule','/classes','/post','/students','/families','/fees','/menu','/student/c3b6ca59-4956-478f-864d-fc559ce7a269']){ await p.goto(L.BASE+path,{waitUntil:'networkidle'}).catch(()=>{}); await p.waitForTimeout(1200); const t=await H.text(p,1500); dl.push(`${path}: sign-in shown=${/Sign in/.test(t)&&/Email address/.test(t)} ; coach data leaked=${/Q58|Ria|Fictional R3/.test(t)}`); if(path==='/post') await H.shot(p,'coach-v3-post-contract-Q7-003','01-signed-out-post-url'); if(path==='/schedule'){ await H.shot(p,'coach-v3-schedule-post-Q7-003','01-signed-out-schedule-url'); } if(path==='/students') await H.shot(p,'coach-v3-screens-Q7-003','01-signed-out-students-url'); if(path==='/families') await H.shot(p,'coach-w1-families-Q7-003','01-signed-out-families-url'); if(path==='/fees') await H.shot(p,'coach-v3-topbar-today-tiles-Q7-003','01-signed-out-fees-url'); }
  log(dl.join('\n')); await ctx.close();
  // parent session opening the coach app
  const pp=pages.parent; await pp.goto(L.BASE+'/',{waitUntil:'networkidle'}); await pp.waitForTimeout(6000); const t=await H.text(pp,1500); log('parent session at coach URL: '+t.replace(/\n/g,' | ').slice(0,400)+' ; leaked='+/Q58 Clay|Aarav|Hidden Kid/.test(t)); await H.shot(pp,'coach-v3-post-contract-Q7-003','02-parent-at-coach-url'); await H.shot(pp,'coach-w1-families-Q7-003','02-parent-at-coach-url'); await H.shot(pp,'coach-v3-screens-Q7-003','02-parent-at-coach-url');
  await pp.goto(L.BASE+'/parent',{waitUntil:'networkidle'}).catch(()=>{});
  // assistant
  const a=pages.assist; await a.reload({waitUntil:'networkidle'}); await a.waitForTimeout(5000); const ta=await H.text(a,1500); log('assistant view: '+ta.replace(/\n/g,' | ').slice(0,300)); await H.shot(a,'coach-v3-screens-Q7-003','03-assistant-view'); await H.shot(a,'coach-v3-post-contract-Q7-003','03-assistant-view');
}
