import * as H from './h5.mjs'; import * as P from './proto2.mjs';
export default async function({coach:page,browser,L,log}){
  await H.toToday(page); await H.waitNeeds(page);
  await page.screenshot({path:H.SH+'coach-v3-nav-today-SC-005--01-app-nav-post.png',clip:{x:0,y:744,width:390,height:100}});
  await H.tab(page,'Post'); await page.screenshot({path:H.SH+'coach-v3-nav-today-SC-005--02-app-nav-post-active.png',clip:{x:0,y:744,width:390,height:100}});
  const m=await page.evaluate(()=>{ const t=[...document.querySelectorAll('[role=tab]')].find(e=>/Post/.test(e.innerText)); const kids=[...t.querySelectorAll('*')].filter(e=>e.children.length===0&&e.textContent.trim()); return kids.map(k=>{ const b=k.getBoundingClientRect(); return {t:k.textContent.trim(),top:Math.round(b.top),bottom:Math.round(b.bottom)}; }); });
  log('Post tab glyph/label boxes: '+JSON.stringify(m)+' overlap='+(m.length>1&&m[0].bottom>m[1].top));
  const {ctx,p}=await P.open(browser); await P.to(p,'today'); await p.screenshot({path:H.SH+'coach-v3-nav-today-SC-005--03-v4-nav.png',clip:{x:0,y:744,width:390,height:100}}); await ctx.close();
}
