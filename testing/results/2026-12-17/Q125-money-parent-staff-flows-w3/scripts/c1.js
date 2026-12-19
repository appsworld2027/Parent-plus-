const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);
await L.signin(p,'qa-q125-coach@example.test');await p.waitForTimeout(8000);
await p.getByRole('button',{name:/Mark attendance for 1 class/}).click();await p.waitForTimeout(3000);await p.getByRole('button',{name:/^Attendance for QA Q125 Maths at 16:00/}).click();await p.waitForTimeout(4000);
console.log(await L.body(p));console.log(JSON.stringify(await L.tabs(p)));await L.shot(p,'c1','attendance-screen');console.log(w.net.filter(x=>/ [45]\d\d$/.test(x)),w.errs);await b.close()})();
