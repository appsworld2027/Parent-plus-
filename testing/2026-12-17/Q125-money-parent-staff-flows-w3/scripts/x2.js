const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
await L.signin(p,'qa-q125-owner@example.test');await p.waitForTimeout(7000);
await L.tab(p,'Schedule');console.log(await L.body(p));console.log(JSON.stringify(await L.tabs(p)));await L.shot(p,'x2','schedule');
await p.getByRole('button',{name:/Schedule a class|Add a class|New class/i}).first().click().catch(e=>console.log('noclick'));await p.waitForTimeout(2500);console.log(await L.body(p));await L.shot(p,'x2','schedule2');
console.log(w.net.filter(x=>/ [45]\d\d$/.test(x)),w.errs);await b.close()})();
