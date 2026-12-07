// node audit.mjs <account> <targetsJSONfile>  -> per target: axe, names, live regions, 7 sizes, 200% (640x400), screenshots
import {launch,BASE,DIR,EMAIL,PW,signin,AXE} from './lib.mjs'; import fs from 'node:fs';
const [acct,tf]=process.argv.slice(2); const T=JSON.parse(fs.readFileSync(tf,'utf8'));
const SIZES=[[320,568],[390,844],[768,1024],[1440,900],[568,320],[844,390],[1024,768]];
const b=await launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
const cons=[]; p.on('console',m=>{if(m.type()==='error')cons.push(m.text().slice(0,150))}); p.on('response',r=>{if(r.status()>=400)cons.push('HTTP '+r.status()+' '+r.url().slice(0,110))});
const res={};
async function idle(){ await p.waitForFunction(()=>!/Loading|Checking…|Opening your workspace/.test(document.body.innerText),null,{timeout:20000}).catch(()=>{}); await p.waitForTimeout(600); }
async function geo(){ return p.evaluate(()=>{ const W=innerWidth; const de=document.documentElement;
 const ctr=[...document.querySelectorAll('button,[role=button],[role=tab],[role=radio],[role=checkbox],a[href],input,textarea,select')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0});
 const clipped=ctr.filter(e=>{const r=e.getBoundingClientRect();const sc=e.closest('[style*="overflow"]');return (r.right>W+1||r.left<-1)}).map(e=>(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,30));
 const tabs=[...document.querySelectorAll('[role=tab]')].map(e=>e.getBoundingClientRect()); let tabOverlap=0; for(let i=0;i<tabs.length;i++)for(let j=i+1;j<tabs.length;j++){const a=tabs[i],c=tabs[j]; if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1) tabOverlap++;}
 // text clipped by ellipsis / hidden overflow
 const trunc=[...document.querySelectorAll('div')].filter(d=>{if(d.children.length)return false; const s=getComputedStyle(d);return d.scrollWidth>d.clientWidth+2&&(s.overflow==='hidden'||s.textOverflow==='ellipsis')}).map(d=>d.textContent.slice(0,30)).slice(0,6);
 const tabLabelOverflow=[...document.querySelectorAll('[role=tab]')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).length;
 return {ovX:Math.max(de.scrollWidth,document.body.scrollWidth)-W,nClipped:clipped.length,clipped:clipped.slice(0,5),tabOverlap,tabLabelOverflow,trunc}; }); }
async function nav(t){ await p.setViewportSize({width:390,height:844});
 if(t.unauth){ await p.goto(BASE+t.unauth,{waitUntil:'networkidle'}); }
 else { await p.getByRole('tab',{name:acct==='parent'?'Parent Home':'Today',exact:true}).click().catch(()=>{}); await idle(); }
 const fn=new Function("p","BASE",'return (async()=>{'+t.go+'})()'); await fn(p,BASE); await idle(); }
if(acct!=='none'){ await signin(p,EMAIL(acct),PW,acct==='parent'?'parent':'coach'); await p.getByRole('tab',{name:acct==='parent'?'Parent Home':'Today',exact:true}).waitFor({timeout:40000}).catch(()=>{}); await idle(); }
for(const t of T){ const r={key:t.key}; try{ await nav(t);
 await p.screenshot({path:`${DIR}/screenshots/Q44-A11Y-${t.key}--390x844.png`,fullPage:true});
 await p.addScriptTag({content:AXE});
 const ax=await p.evaluate(async()=>{const r=await window.axe.run(document,{resultTypes:['violations']}); return r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,t:v.nodes.slice(0,3).map(x=>x.target.join(' ')+' :: '+(x.html||'').slice(0,80))}));});
 r.axe=ax; r.serious=ax.filter(v=>['serious','critical'].includes(v.impact)).map(v=>v.id+'('+v.impact+','+v.n+')');
 r.names=await p.evaluate(()=>{const c=[...document.querySelectorAll('button,[role=button],[role=tab],[role=radio],[role=checkbox],input,textarea,select,a[href]')].filter(e=>e.offsetParent!==null); const un=c.filter(e=>!((e.getAttribute('aria-label')||e.textContent||e.getAttribute('placeholder')||e.getAttribute('title')||'').trim()) && !(e.id&&document.querySelector('label[for="'+e.id+'"]')) && !e.getAttribute('aria-labelledby')); return {controls:c.length,unnamed:un.length,unnamedHtml:un.slice(0,3).map(e=>e.outerHTML.slice(0,100))};});
 r.live=await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>(e.getAttribute('role')||'')+'/'+(e.getAttribute('aria-live')||'')+':'+e.textContent.slice(0,40)));
 r.sizes={}; for(const [w,h] of SIZES){ await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(500); r.sizes[w+'x'+h]=await geo();
   if([320,1440,844].includes(w)) await p.screenshot({path:`${DIR}/screenshots/Q44-SIZE-${t.key}--${w}x${h}.png`}); }
 await p.setViewportSize({width:640,height:400}); await p.waitForTimeout(600); r.zoom200=await geo();
 r.contrast=await p.evaluate(async()=>{const x=await window.axe.run(document,{runOnly:['color-contrast']}); return x.violations.map(v=>({n:v.nodes.length,t:v.nodes.slice(0,4).map(n=>n.any?.[0]?.message?.slice(0,90)+' :: '+(n.html||'').slice(0,60))}));});
 await p.screenshot({path:`${DIR}/screenshots/Q44-ZOOM200-${t.key}--1280x800at200.png`});
 }catch(e){ r.error=e.message.slice(0,200); await p.screenshot({path:`${DIR}/screenshots/Q44-A11Y-${t.key}--error.png`}).catch(()=>{}); }
 res[t.key]=r; console.log(t.key, r.error||'', 'serious',JSON.stringify(r.serious),'unnamed',r.names?.unnamed,'live',r.live?.length,'sizes',r.sizes&&Object.entries(r.sizes).map(([k,v])=>k+':'+v.ovX+'/'+v.nClipped+(v.tabOverlap?'/TO'+v.tabOverlap:'')).join(' '),'z200',r.zoom200&&JSON.stringify([r.zoom200.ovX,r.zoom200.nClipped,r.zoom200.tabOverlap,r.zoom200.tabLabelOverflow]),'contrast',r.contrast?.map(c=>c.n).join(','));
 fs.writeFileSync(`${DIR}/data/audit-${acct}-${tf.split('/').pop()}`,JSON.stringify({res,console:[...new Set(cons)].slice(0,40)},null,1)); }
await b.close();
