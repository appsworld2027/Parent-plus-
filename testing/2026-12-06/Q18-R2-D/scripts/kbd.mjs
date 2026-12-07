// node kbd.mjs <account> <flows.json> [only-key]  keyboard-only flows. Steps: {tab:"regex"} Tab until focused name matches; {stab} Shift+Tab; {key:"Enter"}; {type:"text"}; {expect:"regex"}; {wait:ms}; {shot:"step"}; {go:"js"} (setup only, mouse allowed, recorded)
import {launch,BASE,DIR,EMAIL,PW,signin} from './lib.mjs'; import fs from 'node:fs';
const [acct,ff,only]=process.argv.slice(2); const F=JSON.parse(fs.readFileSync(ff,'utf8')).filter(f=>!only||f.key===only);
const b=await launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
const cons=[]; p.on('response',r=>{if(r.status()>=400)cons.push('HTTP '+r.status()+' '+r.request().method()+' '+r.url().slice(0,100))});
async function idle(){ await p.waitForFunction(()=>!/Loading|Checking…|Opening your workspace/.test(document.body.innerText),null,{timeout:20000}).catch(()=>{}); await p.waitForTimeout(500); }
const focusInfo=()=>p.evaluate(()=>{const e=document.activeElement; if(!e||e===document.body) return {name:'(body)',vis:false,tag:'BODY'};
 const s=getComputedStyle(e); const vis=(s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0)||s.boxShadow!=='none';
 const nm=(e.getAttribute('aria-label')||(e.labels&&e.labels[0]?.textContent)||e.getAttribute('placeholder')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,60);
 const r=e.getBoundingClientRect(); return {name:nm,vis,tag:e.tagName,role:e.getAttribute('role'),inDialog:!!e.closest('[role=dialog],[aria-modal=true]'),y:Math.round(r.top)};});
if(acct!=='none'){ await signin(p,EMAIL(acct),PW,acct==='parent'?'parent':'coach'); await p.getByRole('tab',{name:acct==='parent'?'Parent Home':'Today',exact:true}).waitFor({timeout:40000}).catch(()=>{}); await idle(); }
const all={};
for(const f of F){ const log=[]; let ok=true; let fail='';
 try{ if(f.start){ await p.goto(BASE+f.start,{waitUntil:'networkidle'}); } else if(acct!=='none'){ await p.getByRole('tab',{name:acct==='parent'?'Parent Home':'Today',exact:true}).click().catch(()=>{}); await idle(); }
  await p.evaluate(()=>{document.activeElement?.blur(); window.scrollTo(0,0);}); await p.mouse.click(2,300).catch(()=>{});
  let i=0; for(const s of f.steps){ i++;
   if(s.go){ const fn=new Function('p','return (async()=>{'+s.go+'})()'); await fn(p); await idle(); log.push({setup:s.go.slice(0,60)}); continue; }
   if(s.wait){ await p.waitForTimeout(s.wait); await idle(); continue; }
   if(s.tab){ const re=new RegExp(s.tab,'i'); let n=0, info, seen=[]; for(;n<(s.max||120);n++){ await p.keyboard.press(s.back?'Shift+Tab':'Tab'); info=await focusInfo(); seen.push(info.name.slice(0,25)); if(re.test(info.name)) break; }
     if(!re.test(info.name)){ ok=false; fail=`step ${i}: "${s.tab}" not reachable by Tab (${n} presses)`; log.push({tab:s.tab,reached:false,seen:seen.slice(-12)}); break; }
     log.push({tab:s.tab,presses:n+1,focusVisible:info.vis,inDialog:info.inDialog,name:info.name}); if(!info.vis) log.at(-1).noRing=true; continue; }
   if(s.key){ await p.keyboard.press(s.key); await p.waitForTimeout(s.after||1200); await idle(); const fi=await focusInfo(); log.push({key:s.key,focusAfter:fi.name.slice(0,40),focusTag:fi.tag}); continue; }
   if(s.type!==undefined){ await p.keyboard.type(s.type,{delay:5}); log.push({type:s.type.slice(0,30)}); continue; }
   if(s.expect){ const re=new RegExp(s.expect,'i'); let t=''; for(let k=0;k<(s.secs||15);k++){ t=await p.locator('body').innerText(); if(re.test(t)) break; await p.waitForTimeout(1000);} 
     if(!re.test(t)){ ok=false; fail=`step ${i}: expected /${s.expect}/ not shown`; log.push({expect:s.expect,found:false}); break; } const live=await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>(e.getAttribute('role')||'')+'/'+(e.getAttribute('aria-live')||'')+':'+e.textContent.trim().slice(0,50)).filter(x=>x.length>4)); log.push({expect:s.expect,found:true,live}); continue; }
   if(s.shot){ await p.screenshot({path:`${DIR}/screenshots/Q44-KBD-${f.key}--${s.shot}.png`}); log.push({shot:`Q44-KBD-${f.key}--${s.shot}.png`}); continue; }
  }
 }catch(e){ ok=false; fail='error '+e.message.slice(0,150); }
 await p.screenshot({path:`${DIR}/screenshots/Q44-KBD-${f.key}--${ok?'end':'fail'}.png`}).catch(()=>{});
 const noRing=log.filter(l=>l.noRing).map(l=>l.name);
 all[f.key]={ok,fail,noRing,log}; console.log(f.key, ok?'OK':'FAIL', fail, noRing.length?'noRing:'+noRing.join('|'):'', JSON.stringify(log.filter(l=>l.key).map(l=>l.focusAfter)));
 const out=`${DIR}/data/kbd-${acct}-${ff.split('/').pop()}`; const prev=fs.existsSync(out)?JSON.parse(fs.readFileSync(out)):{}; fs.writeFileSync(out,JSON.stringify({...prev,...all,_console:[...new Set(cons)].slice(0,30)},null,1)); }
await b.close();
