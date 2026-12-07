import * as H from './h5.mjs'; import * as P from './proto2.mjs';
const grab=(sel)=>{ const out={}; const f=(el,tag)=>{ const c=getComputedStyle(el); out[tag]={r:c.borderRadius,bg:c.backgroundColor,color:c.color,fs:c.fontSize,fw:c.fontWeight,h:Math.round(el.getBoundingClientRect().height),w:Math.round(el.getBoundingClientRect().width)}; }; return out; };
export default async function({coach:page,browser,L,log,q}){
  await H.toToday(page); await H.waitNeeds(page);
  const appStyles=await page.evaluate(()=>{ const tabs=[...document.querySelectorAll('[role=tab]')]; const out={}; const st=el=>{ const c=getComputedStyle(el),b=el.getBoundingClientRect(); return {radius:c.borderRadius,bg:c.backgroundColor,color:c.color,fs:c.fontSize,fw:c.fontWeight,h:Math.round(b.height),w:Math.round(b.width),y:Math.round(b.y)}; };
    tabs.forEach(t=>{ const lab=t.innerText.trim(); const sel=t.getAttribute('aria-selected'); out[lab]=st(t); const l=[...t.querySelectorAll('*')].find(e=>e.children.length===0&&e.textContent.trim()===lab); if(l) out[lab+'_label']=st(l); }); out.bar=st(tabs[0].parentElement); out.bar2=st(tabs[0].parentElement.parentElement); return out; });
  log('APP '+JSON.stringify(appStyles));
  const {ctx,p}=await P.open(browser); await P.to(p,'today'); 
  const prStyles=await p.evaluate(()=>{ const st=el=>{ const c=getComputedStyle(el),b=el.getBoundingClientRect(); return {radius:c.borderRadius,bg:c.backgroundColor,color:c.color,fs:c.fontSize,fw:c.fontWeight,h:Math.round(b.height),w:Math.round(b.width),y:Math.round(b.y)}; }; const out={}; const nav=document.querySelector('nav')||[...document.querySelectorAll('*')].find(e=>/Today.*Schedule.*Post.*Students.*Fees/s.test(e.innerText||'')&&e.querySelectorAll('button').length>=5&&e.children.length<=6); if(!nav) return {err:'no nav'}; out.bar=st(nav); [...nav.querySelectorAll('button')].forEach(b=>{ out[b.innerText.trim().replace(/\s+/g,' ')]=st(b); }); return out; });
  log('V4 '+JSON.stringify(prStyles)); await P.shot(p,'coach-v3-nav-today-SC-009','02-v4-prototype-today'); await H.shot(page,'coach-v3-nav-today-SC-009','01-app-today'); await ctx.close();
}
