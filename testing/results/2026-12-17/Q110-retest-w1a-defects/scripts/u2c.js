const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q110-ownera@example.test');await p.waitForTimeout(12000);const t=await full(p);
console.log('persisted originalLook, fresh sign-in; personalised markers:',/Make it yours|Peek at your plan|coachplus\./.test(t));console.log(t.slice(0,400));await L.shot(p,'Q110-6313','today-fresh-signin-originalLook');await b.close();})();
