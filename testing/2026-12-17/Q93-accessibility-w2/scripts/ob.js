const L=require('./lib');(async()=>{const {b,c,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test');
await p.getByLabel('Your name').fill('QA Q93 Coach');await p.getByRole('radio',{name:'F'}).click();await p.getByRole('checkbox',{name:'Drawing'}).click();
await p.waitForTimeout(500);console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input')].map(i=>i.getAttribute('aria-label')+'='+i.value))));
await p.screenshot({path:L.EV+'ob1.png',fullPage:true});
await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(6000);
const d=await L.dump(p);console.log(d.url,d.text);console.log(d.ctl.join('\n'));await p.screenshot({path:L.EV+'ob2.png'});
await b.close()})()
