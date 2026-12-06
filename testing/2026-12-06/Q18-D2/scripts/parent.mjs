// Parent: sign up (fictional), family setup, add child at 1280x800 (QA-DEF-502 re-check), then 390x844 timings per tab
import {launch,BASE,DIR,dump} from './lib.mjs'; import fs from 'node:fs';
const EMAIL='qa-q29-r1-parent@example.test', PW=process.env.QA_PW; const res={};
const b=await launch();
let ctx=await b.newContext({viewport:{width:1280,height:800}}); let p=await ctx.newPage();
await p.goto(BASE+'/parent/signup',{waitUntil:'networkidle'}); await p.waitForTimeout(800);
await p.getByLabel('Email address',{exact:true}).fill(EMAIL); await p.getByLabel('Password',{exact:true}).fill(PW); await p.getByLabel('Confirm password',{exact:true}).fill(PW);
await p.getByRole('button',{name:'Create account',exact:true}).click(); await p.waitForTimeout(6000);
await p.getByLabel('Your parent name',{exact:true}).fill('Q29 Parent Test'); await p.getByLabel('Family name',{exact:true}).fill('Q29 Test Family');
await p.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Add my first child',exact:true}).click(); await p.waitForTimeout(1000);
await p.getByLabel('Child name',{exact:true}).fill('Ria Test');
const sv=p.getByRole('button',{name:'Save child',exact:true}); const bb=await sv.boundingBox(); res.def502={viewport:'1280x800',saveBox:bb};
await p.screenshot({path:`${DIR}/screenshots/QA-DEF-502--1280x800-add-child.png`});
try{ await sv.click({timeout:6000}); res.def502.click='ok'; }catch(e){ res.def502.click='timeout: '+e.message.split('\n')[0]; }
// can the user scroll to it?
await p.mouse.wheel(0,2000); await p.waitForTimeout(500); res.def502.boxAfterWheel=await sv.boundingBox().catch(()=>null);
await p.screenshot({path:`${DIR}/screenshots/QA-DEF-502--1280x800-after-scroll.png`});
await ctx.close();
// 390x844: sign in, add child if needed, time tabs
ctx=await b.newContext({viewport:{width:390,height:844}}); p=await ctx.newPage(); let n=0; p.on('request',()=>n++);
await p.goto(BASE+'/parent',{waitUntil:'networkidle'});
await p.getByLabel('Email address',{exact:true}).fill(EMAIL); await p.getByLabel('Password',{exact:true}).fill(PW);
n=0; let t=Date.now(); await p.getByRole('button',{name:'Sign in',exact:true}).click();
const homeTab=p.getByRole('tab',{name:'Parent Home',exact:true});
await Promise.race([homeTab.waitFor({timeout:30000}), p.getByRole('button',{name:'Save child',exact:true}).waitFor({timeout:30000}), p.getByRole('button',{name:'Add my first child',exact:true}).waitFor({timeout:30000})]).catch(()=>{});
res.signin_to_first_screen_ms=Date.now()-t; res.signin_requests=n;
if(!await homeTab.isVisible()){ if(await p.getByRole('button',{name:'Add my first child',exact:true}).isVisible()) await p.getByRole('button',{name:'Add my first child',exact:true}).click();
  await p.getByLabel('Child name',{exact:true}).fill('Ria Test'); await p.getByRole('button',{name:'Save child',exact:true}).click(); await homeTab.waitFor({timeout:20000}); res.child_saved_at_390=true; }
await p.waitForLoadState('networkidle').catch(()=>{}); await p.screenshot({path:`${DIR}/screenshots/Q29-PARENT-home--390x844.png`});
const tabs=await p.getByRole('tab').allInnerTexts(); res.tabs=tabs;
res.perTab=[];
for(const name of tabs.map(s=>s.trim()).filter(Boolean)){ n=0; t=Date.now(); await p.getByRole('tab',{name,exact:true}).click().catch(()=>{}); await p.waitForTimeout(300); await p.waitForLoadState('networkidle').catch(()=>{}); res.perTab.push({tab:name,ms:Date.now()-t,requests:n,ovX:await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)}); }
console.log(JSON.stringify(res,null,1)); fs.writeFileSync(`${DIR}/data/parent.json`,JSON.stringify(res,null,1));
await b.close();
