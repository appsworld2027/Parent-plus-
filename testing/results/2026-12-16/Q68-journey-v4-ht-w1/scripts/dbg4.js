const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(3500);
await p.getByRole('button',{name:'Open classes and attendance'}).click();await p.waitForTimeout(2000);await p.getByRole('button',{name:'Attendance for Maths Grade 6 at 21:00'}).click();await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>[...document.querySelectorAll('[role]')].filter(e=>e.offsetParent&&/present|late|absent|excused/i.test(e.innerText||e.getAttribute('aria-label')||'')).map(e=>e.getAttribute('role')+':'+(e.getAttribute('aria-label')||e.innerText).slice(0,60)).join('\n')));
await b.close();})();
