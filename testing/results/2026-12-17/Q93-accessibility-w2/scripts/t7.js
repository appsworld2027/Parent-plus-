const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(600);await p.getByRole('button',{name:'Settings and account',exact:true}).click();await p.waitForTimeout(1200);
await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(6000);
console.log('mouseOnly',await L.mouseOnly(p));
const ss=await p.evaluate(()=>[...document.querySelectorAll('[role=radio],[role=button],[role=checkbox],button')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.tagName+'|'+e.getAttribute('role')+'|'+e.getAttribute('aria-label')+'|aria-checked='+e.getAttribute('aria-checked')+'|aria-pressed='+e.getAttribute('aria-pressed')+'|sel='+e.getAttribute('aria-selected')+'|'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)+'|'+(e.innerText||'').replace(/\n/g,' ').slice(0,25)));console.log(ss.join('\n'));
await p.screenshot({path:L.EV+'style-full.png',fullPage:true});
await b.close()})()
