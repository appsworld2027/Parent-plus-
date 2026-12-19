const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.parentIn(p,'qa-q110-parenta@example.test');await p.getByRole('tab',{name:'Receipts'}).waitFor({timeout:60000});await p.waitForTimeout(2500);
// 6319 offline refresh
const before=await full(p);await c.setOffline(true);
const hb=p.getByRole('button',{name:/Refresh/}).first();console.log('refresh btns',await p.getByRole('button',{name:/Refresh|↻/}).evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.innerText)));
await p.getByText('↻').first().click().catch(async()=>{await hb.click();});await p.waitForTimeout(4000);
const after=await full(p);const al=await p.getByRole('alert').allInnerTexts();const live=await p.evaluate(()=>[...document.querySelectorAll('[aria-live]')].map(e=>e.innerText));
const changed=after!==before;console.log('offline refresh: alerts',al,'live',live,'text changed',changed);const e1=await L.shot(p,'Q110-6319','offline-refresh');
await c.setOffline(false);
// aria-pressed on Thank you
const ty=p.getByRole('button',{name:/Thank you/}).first();await p.waitForTimeout(1500);await ty.click();await p.waitForTimeout(3000);
const attrs=await ty.evaluate(e=>({pressed:e.getAttribute('aria-pressed'),checked:e.getAttribute('aria-checked'),selected:e.getAttribute('aria-selected'),role:e.getAttribute('role'),label:e.getAttribute('aria-label'),text:e.innerText}));console.log('Thank you attrs',attrs);
const e2=await L.shot(p,'Q110-6319','thank-you');
const silent=al.length===0&&live.every(x=>!x.trim());const noState=!attrs.pressed&&!attrs.checked&&!attrs.selected;
L.R('QA-DEF-6319',silent||noState?'STILL FAILS':'FIXED ON THIS BUILD',`offline header refresh: alerts=${JSON.stringify(al)} live-regions=${JSON.stringify(live)} screen text changed=${changed} (silent=${silent}); after tapping Thank you the button exposes ${JSON.stringify(attrs)} (no aria-pressed/checked/selected: ${noState})`,e1+';'+e2);
await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,300)));
