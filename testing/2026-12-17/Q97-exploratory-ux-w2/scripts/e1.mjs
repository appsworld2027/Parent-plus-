import * as H from './hl.mjs';
const b=await H.launch();
for(const w of [390,360,1280]){const c=await H.ctx(b,{viewport:{width:w,height:w===1280?800:844}});const p=await c.newPage();const x=H.watch(p);
await p.goto(H.BASE+'/');await p.waitForTimeout(3500);
console.log('--',w,await H.body(p).then(t=>t.slice(0,700)));
await H.shot(p,'E1-landing-'+w,'home');
// overflow & small targets
console.log(JSON.stringify(await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,small:[...document.querySelectorAll('button,a[href],input,[role=tab]')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return [ (e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,30),Math.round(r.width),Math.round(r.height)]}).filter(a=>a[1]<44||a[2]<44)}))));
console.log(x.errs, x.bad);
await c.close();}
await b.close();
