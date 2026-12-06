// Network drop mid-save on Class attendance (real backend), then back online and retry
import {launch,BASE,DIR,dump} from './lib.mjs'; import fs from 'node:fs';
const b=await launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage(); const log={};
const posts=[]; p.on('request',r=>{ if(r.method()!=='GET'&&/supabase/.test(r.url())) posts.push(r.method()+' '+r.url().replace(/\?.*/,'').slice(-60)); });
await p.goto(BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill('qa-q29-r1-coach@example.test'); await p.getByLabel('Password',{exact:true}).fill(process.env.QA_PW);
await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('tab',{name:'Schedule',exact:true}).click({timeout:30000});
await p.getByRole('button',{name:'Attendance for Q29 Chess Basics at 17:00'}).click({timeout:20000}); await p.getByText('Mark all present').waitFor({timeout:20000}); await p.waitForTimeout(1500);
await p.getByRole('button',{name:'Mark all present'}).click(); await p.waitForTimeout(500);
await ctx.setOffline(true); posts.length=0;
await p.getByRole('button',{name:'Save attendance to class'}).click(); await p.waitForTimeout(4000);
await p.screenshot({path:`${DIR}/screenshots/Q29-OFFLINE-01--attendance-save-offline.png`});
log.offlineText=(await p.locator('body').innerText()).match(/[^\n]*(offline|internet|connection|could not|couldn|failed|not saved|try again)[^\n]*/gi);
log.offlineWrites=[...posts]; await ctx.setOffline(false); await p.waitForTimeout(2000);
await p.screenshot({path:`${DIR}/screenshots/Q29-OFFLINE-01--back-online-before-retry.png`});
posts.length=0; await p.getByRole('button',{name:'Save attendance to class'}).click().catch(e=>log.retryErr=e.message.split('\n')[0]); await p.waitForTimeout(5000);
log.retryWrites=[...posts]; log.afterRetryText=(await p.locator('body').innerText()).match(/[^\n]*(saved|marked|present)[^\n]*/gi)?.slice(0,8);
await p.screenshot({path:`${DIR}/screenshots/Q29-OFFLINE-01--after-retry.png`});
// double-submit
posts.length=0; const s=p.getByRole('button',{name:'Save attendance to class'}); if(await s.isVisible()){ await s.click(); await s.click().catch(()=>{}); } await p.waitForTimeout(4000); log.doubleTapWrites=[...posts];
await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(3000);
console.log(JSON.stringify(log,null,1)); fs.writeFileSync(`${DIR}/data/offline.json`,JSON.stringify(log,null,1)); await b.close();
