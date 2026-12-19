import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.psignin(p,'qa-q97-parenta@example.test');await p.waitForTimeout(9000);
console.log((await H.body(p)).slice(0,300));
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('[role=button],[role=tab],button,a')].filter(e=>e.offsetParent).slice(-12).map(e=>[e.tagName,e.getAttribute('role'),e.getAttribute('aria-label'),(e.innerText||'').slice(0,20)]))));
await b.close();
