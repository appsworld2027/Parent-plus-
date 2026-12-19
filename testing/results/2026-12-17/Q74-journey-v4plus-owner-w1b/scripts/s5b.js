const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.menu(p,'Quick start');await p.waitForTimeout(2500);
console.log((await L.body(p)).slice(0,300));await L.shot(p,'dbg','qs');console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>({tag:e.tagName,ph:e.placeholder,al:e.getAttribute('aria-label'),id:e.id,lbl:[...(e.labels||[])].map(l=>l.innerText),lby:e.getAttribute('aria-labelledby'),type:e.type})))));
await b.close();})().catch(e=>{console.error(e.message)});
