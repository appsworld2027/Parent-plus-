import {launch,BASE,DIR,EMAIL,PW,signin} from './lib.mjs'; import fs from 'node:fs';
const acct=process.argv[2]; const T=JSON.parse(fs.readFileSync(process.argv[3],'utf8')).filter(t=>process.argv[4].split(',').includes(t.key));
const b=await launch(); const ctx=await b.newContext({viewport:{width:195,height:422},deviceScaleFactor:2}); const p=await ctx.newPage(); const out={};
const home=acct==='parent'?'Parent Home':'Today';
if(acct!=='none'){ await signin(p,EMAIL(acct),PW,acct==='parent'?'parent':'coach'); await p.getByRole('tab',{name:home,exact:true}).waitFor({timeout:40000}).catch(()=>{}); await p.waitForTimeout(2000);}
for(const t of T){ try{ if(t.unauth) await p.goto(BASE+t.unauth,{waitUntil:'networkidle'}); else { await p.getByRole('tab',{name:home,exact:true}).click().catch(()=>{}); await p.waitForTimeout(2000);} 
 await (new Function('p','BASE','return (async()=>{'+t.go+'})()'))(p,BASE); await p.waitForTimeout(2500);
 const g=await p.evaluate(()=>{const W=innerWidth; const tabs=[...document.querySelectorAll('[role=tab]')]; let ov=0; const R=tabs.map(e=>e.getBoundingClientRect()); for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],c=R[j]; if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1) ov++;}
  const tabTextOverflow=tabs.filter(e=>[...e.querySelectorAll('div')].some(d=>!d.children.length&&d.scrollWidth>d.clientWidth+1)).map(e=>e.textContent.trim().slice(0,12));
  const ctr=[...document.querySelectorAll('button,[role=button],[role=tab],input,textarea')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>W+1||r.left<-1)}).length;
  const textOv=[...document.querySelectorAll('div')].filter(d=>!d.children.length&&d.textContent.trim()&&d.scrollWidth>d.clientWidth+2).map(d=>d.textContent.trim().slice(0,25)).slice(0,6);
  return {ovX:document.documentElement.scrollWidth-W,tabOverlap:ov,tabTextOverflow,ctrClipped:ctr,textOv};});
 await p.screenshot({path:`${DIR}/screenshots/Q44-ZOOM200P-${t.key}--195x422dpr2.png`}); out[t.key]=g; console.log(t.key,JSON.stringify(g));
}catch(e){console.log(t.key,'ERR',e.message.slice(0,100))} }
fs.writeFileSync(`${DIR}/data/z195-${acct}.json`,JSON.stringify(out,null,1)); await b.close();
