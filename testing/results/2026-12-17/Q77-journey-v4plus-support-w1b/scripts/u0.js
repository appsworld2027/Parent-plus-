const L=require('./lib');
(async()=>{const b=await L.launch();
for(const [w,h] of [[390,844],[360,740],[1280,800]]){const c=await L.ctx(b,{viewport:{width:w,height:h}});const p=await c.newPage();await p.goto(L.BASE+'/');await p.waitForTimeout(3500);
 const info=await p.evaluate(()=>{const el=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/switching spaces/i.test(e.textContent||''));return el.map(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return {tag:e.tagName,role:e.getAttribute('role'),live:e.getAttribute('aria-live'),w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.x),y:Math.round(r.y),op:cs.opacity,vis:cs.visibility,clip:cs.clip,pos:cs.position,fs:cs.fontSize,txt:e.textContent.slice(0,80)}});});
 console.log(w,JSON.stringify(info));
 const targets=await p.evaluate(()=>[...document.querySelectorAll('button,a,input,[role=button],[role=tab]')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return {t:(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,30),w:Math.round(r.width),h:Math.round(r.height)}}));
 console.log(w,'targets<44h',JSON.stringify(targets.filter(t=>t.h<44)));
 await L.shot(p,'Q77-J8-00-'+w,'signin');await c.close();}
await b.close();})().catch(e=>console.error(e.message));
