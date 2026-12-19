const L=require('./lib');(async()=>{for(const rm of ['no-preference','reduce']){const {b,p}=await L.ctx(390,844,{reducedMotion:rm});await L.login(p,'qa-q93-coach@example.test',9000);
const info=async(lab)=>{const a=await p.evaluate(()=>document.getAnimations().map(x=>({n:x.animationName||x.transitionProperty||'?',inf:x.effect&&x.effect.getComputedTiming().iterations===Infinity,dur:x.effect&&x.effect.getComputedTiming().duration,state:x.playState})));console.log(rm,lab,'anims',a.length,'infinite',a.filter(x=>x.inf).length,JSON.stringify(a.slice(0,4)))};
await info('today');
await p.getByRole('tab',{name:'Schedule'}).click();await p.waitForTimeout(400);await info('schedule-loading');
await p.waitForTimeout(500);
await p.getByRole('tab',{name:'Today'}).click();await p.waitForTimeout(300);await info('today-return');
console.log(rm,'matchMedia',await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
await b.close()}})()
