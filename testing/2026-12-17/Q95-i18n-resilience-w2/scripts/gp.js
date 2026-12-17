const L=require('./lib');(async()=>{const w=+process.argv[2]||390;const {b,p}=await L.ctx(w,844);
const t0=Date.now();await p.goto(L.BASE+'/c/chitrakala-q95',{waitUntil:'networkidle'});await p.waitForTimeout(4000);console.log('ms',Date.now()-t0,'url',p.url(),'title',await p.title(),'lang',await p.evaluate(()=>document.documentElement.lang));
console.log((await L.txt(p,3500)).replace(/\n/g,' | '));await L.shot(p,'guest-page-'+w,true);
console.log('hscroll',await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]));
await b.close()})()
