const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();
await L.signin(p,'qa-q68-coach@example.test');await p.waitForTimeout(12000);
await L.goTab(p,'Fees');await p.waitForTimeout(3000);await p.getByRole('button',{name:'Fee plan'}).click();await p.waitForTimeout(3000);
const seg=async(l)=>{const t=await p.evaluate(()=>document.body.innerText.replace(/\n+/g,' | '));console.log(l,t.slice(t.indexOf('Fee plan versions'),t.indexOf('Fee plan versions')+260));};
await p.getByLabel('New monthly fee in rupees').fill('1200');await p.getByLabel('Starts on (YYYY-MM-DD)').fill('2026-12-17');await p.getByRole('button',{name:'Save new fee'}).click();await p.waitForTimeout(4000);await seg('HUGE');
await p.getByLabel('New monthly fee in rupees').fill('1200');await p.getByRole('button',{name:'Save new fee'}).click();await p.waitForTimeout(4000);await seg('1200');await L.shot(p,'dbg','fee1200');
await b.close();})();
