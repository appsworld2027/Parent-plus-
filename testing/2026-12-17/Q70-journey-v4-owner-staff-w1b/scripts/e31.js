const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,`qa-q70-owner@example.test`);await p.waitForTimeout(10000);
await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(8000);
await p.getByRole('button',{name:'View profile for Aarav Q70'}).click();await p.waitForTimeout(5000);
const ta=p.getByLabel('Safety and health note');await ta.scrollIntoViewIfNeeded();await ta.fill('Peanut allergy: keep an inhaler in the bag (QA fictional)');await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{const t=document.querySelector('textarea[aria-label="Safety and health note"]');const par=t.closest('div').parentElement.parentElement;return par.innerText.slice(0,500)+'|disabled='+[...par.querySelectorAll('[aria-disabled]')].map(x=>x.getAttribute('aria-label')+x.getAttribute('aria-disabled')).join(',')}));
await p.screenshot({path:'../evidence/e31.png'});await b.close();})();
