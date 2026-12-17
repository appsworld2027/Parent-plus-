const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('CONSOLE',m.type(),m.text().slice(0,200))});p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));
p.on('request',r=>console.log('REQ',r.method(),r.url().slice(0,110)));
await p.goto(L.BASE+'/');await p.waitForTimeout(4000);console.log('LOAD',(await L.body(p)).slice(0,200));
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q69-ownera@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);
console.log('STATE before click',(await L.body(p)).slice(0,120));
await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(3000);console.log('AFTER',(await L.body(p)).slice(0,300));await L.shot(p,'x17','s');
await b.close();})()
