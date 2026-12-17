const L=require('./lib');(async()=>{const {b,p}=await L.ctx(1024,900);await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);await p.getByRole('button',{name:'My Class Page',exact:true}).click();
await p.getByText('Coach page for parents').waitFor({timeout:60000});await p.waitForTimeout(1500);
p.on('response',async r=>{if(/rpc\/(publish|save|ensure|update|set)/.test(r.url())){let b='';try{b=(await r.text()).slice(0,200)}catch{}console.log('RPC',r.status(),r.url().split('/rpc/')[1],b)}});
// 1. empty publish attempt via keyboard
await p.getByRole('button',{name:'Share page by link'}).focus();await p.keyboard.press('Enter');await p.waitForTimeout(2500);
console.log('EMPTY SHARE ->',(await L.dump(p)).text.replace(/\n+/g,' | ').slice(1000,1700));console.log('focus',await L.focused(p));
const inv=await p.evaluate(()=>[...document.querySelectorAll('[aria-invalid=true],[role=alert],[aria-live]')].map(e=>e.tagName+'|'+e.getAttribute('role')+'|live='+e.getAttribute('aria-live')+'|inv='+e.getAttribute('aria-invalid')+'|'+(e.innerText||'').slice(0,60).replace(/\n/g,' ')));console.log('alerts/live/invalid',inv);
await p.screenshot({path:L.EV+'NF04-page-empty-share.png',fullPage:true});
// 2. fill via keyboard
await p.getByLabel('Activity',{exact:true}).fill('');await p.getByLabel('Activity',{exact:true}).focus();await p.keyboard.type('Drawing and clay');await p.keyboard.press('Tab');await p.keyboard.type('Weekend drawing classes for young learners in a small friendly group. We learn colour, line and fun.');
await p.getByRole('textbox',{name:'Age group'}).focus();await p.keyboard.type('7 to 10 years');await p.getByLabel('Area or city').focus();await p.keyboard.type('Pune');await p.getByLabel('Link name').focus();await p.keyboard.type('pune-art-corner');
await p.getByRole('button',{name:'Save draft'}).focus();await p.keyboard.press('Enter');await p.waitForTimeout(3500);console.log('SAVE DRAFT focus',await L.focused(p),'|',(await L.dump(p)).text.replace(/\n+/g,' | ').match(/(Saved|saved|draft)[^|]{0,80}/g));
await p.getByRole('button',{name:'Share page by link'}).focus();await p.keyboard.press('Enter');await p.waitForTimeout(5000);
const t=(await L.dump(p)).text.replace(/\n+/g,' | ');console.log('SHARE ->',t.slice(0,300),'...',t.slice(t.indexOf('Share page by link')-200,t.indexOf('Share page by link')+500));console.log('vals',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>(i.getAttribute('aria-label')||'?')+'='+i.value.slice(0,30)))));console.log('alerts',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('[role=alert]')].map(e=>e.innerText.slice(0,80)))));console.log('focus after share',await L.focused(p));
await p.screenshot({path:L.EV+'NF04-page-share.png',fullPage:true});
const d=await L.dump(p);console.log(d.ctl.filter(x=>/Copy|WhatsApp|Open|Unpublish|link|Share/i.test(x)).join('\n'));
await b.close()})()
