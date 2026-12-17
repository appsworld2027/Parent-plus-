const L=require('./lib');(async()=>{const {b,c,p}=await L.ctx(390,844,{acceptDownloads:true});await L.login(p,'qa-q95-coach@example.test',4000);
await L.menu(p,'Settings and account');await p.getByText('Made for you to share',{exact:true}).first().click();await p.waitForTimeout(8000);
const st=()=>p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>e.getAttribute('role')+':'+e.innerText).join(' || '));
let dls=0;p.on('download',()=>dls++);
await p.getByRole('button',{name:'Download Parent welcome kit'}).click();await p.waitForTimeout(4000);console.log('welcome kit: downloads',dls,'live:',await st());
await p.getByRole('button',{name:'Download Parent welcome kit'}).scrollIntoViewIfNeeded();await L.shot(p,'welcomekit-click');
const t=await L.txt(p,9000);const i=t.indexOf('Parent welcome kit');console.log(t.slice(i-300,i+500).replace(/\n/g,' | '));
await p.getByRole('button',{name:'Download Programme brochure'}).click();await p.waitForTimeout(3000);console.log('brochure live:',await st(),dls);await L.shot(p,'brochure-refusal');
const e=await p.evaluate(()=>{const el=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&/PDF can print/.test(e.innerText||''));if(!el)return null;const r=el.getBoundingClientRect();const cs=getComputedStyle(el);return {x:r.x,y:r.y,w:r.width,h:r.height,color:cs.color,fs:cs.fontSize,role:el.getAttribute('role')||el.parentElement.getAttribute('role')}});console.log(e);
await b.close()})()
