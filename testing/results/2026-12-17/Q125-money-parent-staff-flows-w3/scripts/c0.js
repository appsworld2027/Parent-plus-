const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const t=Date.now();await L.signin(p,'qa-q125-coach@example.test');
await p.waitForFunction(()=>/Today|Good (morning|evening|afternoon)/.test(document.body.innerText),null,{timeout:40000}).catch(()=>{});console.log('signin->today ms',Date.now()-t);await p.waitForTimeout(5000);
console.log(await L.body(p));console.log(JSON.stringify(await L.tabs(p)));await L.shot(p,'c0','coach-today');console.log(w.net.filter(x=>/ [45]\d\d$/.test(x)),w.errs,w.dialogs);
await L.tab(p,'Schedule');console.log('SCHED',await L.body(p));await L.shot(p,'c0','coach-schedule');
await b.close()})();
