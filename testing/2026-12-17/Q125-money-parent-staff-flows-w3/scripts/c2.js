const L=require('./lib');
(async()=>{const b=await L.launch();const p=await (await L.ctx(b)).newPage();const w=L.watch(p);const posts=[];p.on('request',r=>{if(r.method()==='POST'&&/rpc\//.test(r.url()))posts.push(r.url().split('rpc/')[1]+' '+Date.now()%100000)});
await L.signin(p,'qa-q125-coach@example.test');await p.waitForTimeout(8000);
await p.getByRole('button',{name:/Mark attendance for 1 class/}).click();await p.waitForTimeout(3000);await p.getByRole('button',{name:/^Attendance for QA Q125 Maths at 16:00/}).click();await p.waitForTimeout(3500);
console.log(await p.evaluate(()=>[...document.querySelectorAll('*')].filter(e=>e.children.length==0&&e.innerText=='late').map(e=>e.outerHTML.slice(0,200)+' PARENT:'+e.parentElement.outerHTML.slice(0,250))));await p.getByText('late',{exact:true}).click();await p.waitForTimeout(500);await L.shot(p,'c2','late-selected');
const s=p.getByRole('button',{name:'Save attendance to class'});posts.length=0;
const t=Date.now();await s.dblclick();await p.waitForTimeout(100);await p.waitForTimeout(6000);console.log('dbl posts',posts);console.log(await L.body(p));await L.shot(p,'c2','saved');
console.log(w.net.filter(x=>/ [45]\d\d$/.test(x)),w.errs);await b.close()})();
