const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',5000);
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);await p.getByRole('button',{name:'Settings and account',exact:true}).click();await p.waitForTimeout(1000);
await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.getByRole('button',{name:'Language Hindi'}).waitFor({timeout:60000});
console.log('Hindi pressed before',await p.getByRole('button',{name:'Language Hindi'}).getAttribute('aria-pressed'));
await p.getByRole('button',{name:'Language Hindi'}).click();await p.waitForTimeout(3000);
console.log('Hindi pressed after',await p.getByRole('button',{name:'Language Hindi'}).getAttribute('aria-pressed'));
const t=(await L.dump(p)).text;console.log('Devanagari chars in screen',(t.match(/[\u0900-\u097F]/g)||[]).length);
console.log(t.replace(/\n+/g,' | ').match(/Language[^|]*\|[^|]*\|[^|]*/g));
// look for any Hindi toast/ saved
console.log('alerts',await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>e.innerText.slice(0,100))));
await p.screenshot({path:L.EV+'HI-lang-set.png',fullPage:false});
await p.getByRole('tab',{name:'Today'}).click();await p.waitForTimeout(8000);const t2=(await L.dump(p)).text;console.log('Today Devanagari',(t2.match(/[\u0900-\u097F]/g)||[]).length,t2.replace(/\n+/g,' | ').slice(100,420));
await b.close()})()
