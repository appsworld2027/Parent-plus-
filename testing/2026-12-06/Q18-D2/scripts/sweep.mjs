// node sweep.mjs <w>x<h> [parity]  -> coach screens: overflow, clipped controls, requests, timings, screenshots
import {launch,BASE,DIR} from './lib.mjs'; import fs from 'node:fs';
const [size,mode]=process.argv.slice(2); const [w,h]=size.split('x').map(Number);
const EMAIL='qa-q29-r1-coach@example.test', PW=process.env.QA_PW;
const b=await launch();
const MENU=[['families','Families'],['workshops','Workshops'],['journeys','All coach journeys'],['path','My Teaching Path'],['cards','Child cards'],['class-page','My Class Page'],['waitlist','Waitlist and seats'],['my-week','My Week'],['packs-terms-camps','Packs, terms, camps'],['quick-start','Quick start'],['reports','Reports'],['messages','Messages and announcements'],['updates','Updates'],['trials','Trials'],['batches','Batches'],['profile','Profile and verification'],['listing','Listing'],['staff','Staff and roles'],['support','Support and safety'],['settings','Settings and account'],['activity','Activity history']];
const out=[]; const cons=[]; let reqs=[];
function hook(p){ p.on('console',m=>{if(m.type()==='error')cons.push(m.text().slice(0,160))}); p.on('request',r=>reqs.push(r.url())); p.on('requestfailed',r=>cons.push('REQFAILED '+(r.failure()?.errorText)+' '+r.url().slice(0,110))); p.on('response',r=>{if(r.status()>=400)cons.push('HTTP '+r.status()+' '+r.url().slice(0,120))}); }
async function measure(p,name,t0){
  await p.waitForTimeout(300);
  await p.waitForFunction(()=>!/Loading|Checking…/.test(document.body.innerText)&&!document.querySelector('[role=progressbar]'),null,{timeout:15000}).catch(()=>console.log('  still Loading at 15s:',name));
  const settle=Date.now()-t0; await p.waitForLoadState('networkidle',{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  const m=await p.evaluate(()=>{ const W=innerWidth; const de=document.documentElement;
    const ctr=[...document.querySelectorAll('button,[role=button],[role=tab],a[href],input,textarea,select')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0});
    const clipped=ctr.filter(e=>{const r=e.getBoundingClientRect();return r.right>W+1||r.left<-1}).map(e=>(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,30)+' ['+Math.round(e.getBoundingClientRect().left)+'..'+Math.round(e.getBoundingClientRect().right)+']');
    // horizontally clipped text containers (non-scrollable)
    const hscroll=[...document.querySelectorAll('div')].filter(d=>{const s=getComputedStyle(d);return d.scrollWidth>d.clientWidth+2&&s.overflowX==='hidden'&&d.clientWidth>0&&d.clientWidth<W}).length;
    return {pageOverflowX:Math.max(de.scrollWidth,document.body.scrollWidth)-W, clipped:clipped.slice(0,8), nClipped:clipped.length, hiddenOverflowDivs:hscroll, controls:ctr.length};});
  const file=mode==='parity'?`PARITY-${name}--app.png`:`Q29-RESP-${name}--${size}.png`;
  await p.screenshot({path:`${DIR}/screenshots/${file}`,fullPage:false});
  out.push({screen:name,size,settle_ms:settle,requests:reqs.length,...m,shot:'screenshots/'+file}); reqs=[];
  console.log(name,settle,'ms req',out.at(-1).requests,'ovX',m.pageOverflowX,'clipped',m.nClipped,m.clipped.join(';'));
}
// unauthenticated screens
{ const ctx=await b.newContext({viewport:{width:w,height:h}}); const p=await ctx.newPage(); hook(p);
  for(const [name,path,click] of [['sign-in','/',null],['sign-up','/coach/signup',null],['forgot-password','/',"Forgot password?"]]){
    reqs=[]; const t0=Date.now(); await p.goto(BASE+path,{waitUntil:'domcontentloaded'}); await p.getByLabel('Email address',{exact:true}).first().waitFor();
    if(click){await p.getByText(click).click(); await p.waitForTimeout(800);} await measure(p,name,t0); }
  await ctx.close(); }
const ctx=await b.newContext({viewport:{width:w,height:h}}); const p=await ctx.newPage(); hook(p);
await p.goto(BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(EMAIL); await p.getByLabel('Password',{exact:true}).fill(PW);
reqs=[]; let t0=Date.now(); await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:30000}); const firstUsable=Date.now()-t0;
await p.getByRole('button',{name:/Dismiss/}).first().click({timeout:3000}).catch(()=>{});
await measure(p,'today',t0); out.at(-1).first_usable_ms=firstUsable;
for(const tab of ['Schedule','Post','Students','Fees']){ reqs=[]; t0=Date.now(); await p.getByRole('tab',{name:tab,exact:true}).click(); await measure(p,tab.toLowerCase(),t0); }
const todayRevisit=[]; async function home(){ reqs=[]; const t=Date.now(); await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(300); await p.waitForFunction(()=>!/Loading|Checking…/.test(document.body.innerText)&&!document.querySelector('[role=progressbar]'),null,{timeout:25000}).catch(()=>{}); todayRevisit.push([reqs.length,Date.now()-t]); }
await home(); reqs=[]; t0=Date.now(); await p.getByText('☰').click(); await measure(p,'menu',t0);
for(const [name,label] of MENU){ await home(); await p.getByText('☰').click(); await p.waitForTimeout(500);
  if(!await p.getByRole('button',{name:label}).first().isVisible()){ await home(); await p.getByText('☰').click(); await p.waitForTimeout(1500);} 
  try{ reqs=[]; t0=Date.now(); await p.getByRole('button',{name:label}).first().click({timeout:5000}); await measure(p,name,t0);}catch(e){console.log('FAIL',name,e.message.slice(0,100)); out.push({screen:name,size,error:e.message.slice(0,100)});} }
for(const [name,label] of [['speak','Speak feedback'],['unwell','I cannot teach today']]){ await home();
  try{ reqs=[]; t0=Date.now(); await p.getByRole('button',{name:label,exact:true}).first().click({timeout:5000}); await measure(p,name,t0);}catch(e){console.log('FAIL',name,e.message.slice(0,100));} }
await home(); try{ await p.getByText('Follow-ups',{exact:true}).first().scrollIntoViewIfNeeded(); reqs=[]; t0=Date.now(); await measure(p,'followups',t0);}catch(e){console.log('FAIL followups')}
await home(); try{ reqs=[]; t0=Date.now(); await p.getByRole('tab',{name:'Schedule',exact:true}).click(); await p.getByRole('button',{name:'Attendance for Q29 Chess Basics at 17:00'}).click({timeout:15000}); await measure(p,'attendance',t0);}catch(e){console.log('FAIL attendance',e.message.slice(0,100))}
fs.writeFileSync(`${DIR}/data/sweep-${mode||'resp'}-${size}.json`,JSON.stringify({todayRevisit,out,console:[...new Set(cons)]},null,1));
console.log('console/network errors',[...new Set(cons)].slice(0,20));
await b.close();
