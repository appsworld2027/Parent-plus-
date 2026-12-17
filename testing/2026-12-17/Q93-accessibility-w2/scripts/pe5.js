const L=require('./lib');(async()=>{const {b,p}=await L.ctx(390,844);await L.login(p,'qa-q93-coach@example.test',4000);
p.on('response',async r=>{if(/rpc\//.test(r.url())&&!/staff_role|list_|get_coach_parent|get_my_coach_page|ensure/.test(r.url())){let b='';try{b=(await r.text()).slice(0,160)}catch{}console.log('RPC',r.status(),r.url().split('/rpc/')[1],b)}});
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);await p.getByRole('button',{name:'My Class Page',exact:true}).click();
await p.getByText('Coach page for parents').waitFor({timeout:60000});await p.waitForTimeout(1500);
const f=async(n,v)=>{const e=p.getByRole('textbox',{name:n,exact:true});await e.fill(v)};
await f('Activity','Drawing and clay');await f('About your classes','Weekend drawing classes for young learners in a small friendly group. We learn colour, line and fun.');await f('Age group','7 to 10 years');await f('Area or city','Pune');await f('Link name','pune-art-corner');
await p.getByRole('button',{name:'Save draft'}).click();await p.waitForTimeout(4000);
const al=async(l)=>console.log(l,JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>e.getAttribute('role')+'/'+e.getAttribute('aria-live')+': '+e.innerText.slice(0,90)))));
await al('after save');await p.screenshot({path:L.EV+'pe5-after-save.png'});
await p.getByRole('button',{name:'Share page by link'}).click();await p.waitForTimeout(6000);await al('after share');
await p.screenshot({path:L.EV+'pe5-after-share.png',fullPage:true});
console.log((await L.dump(p)).text.replace(/\n+/g,' | ').slice(0,200));
const links=await p.evaluate(()=>[...document.querySelectorAll('a')].map(a=>a.href+'|'+a.innerText));console.log(links);
await b.close()})()
