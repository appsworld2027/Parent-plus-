const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
const t=Date.now();await L.signin(p,'qa-q125-parent@example.test',true);
await p.waitForFunction(()=>/Home|Fees|Schedule/.test(document.body.innerText),null,{timeout:30000}).catch(()=>{});console.log('signin->content ms',Date.now()-t);await p.waitForTimeout(4000);
console.log(await L.body(p));console.log(JSON.stringify(await L.tabs(p)));await L.shot(p,'p0','home');console.log(w.net.filter(x=>/ [45]\d\d$/.test(x)),w.errs,w.dialogs);await b.close()})();
