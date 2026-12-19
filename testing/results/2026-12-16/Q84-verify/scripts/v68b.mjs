import {H,goTab,signin} from './hc.mjs';
const br=await H.launch();const c=await H.ctx(br);const p=await c.newPage();
await signin(p,'qa-q84-coachht@example.test');
await goTab(p,'Fees');await p.waitForTimeout(2500);console.log((await H.body(p)).slice(0,500));
await p.getByRole('button',{name:'Fee plan'}).click();await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Science Grade 7'}).click().catch(()=>console.log('no batch btn'));await p.waitForTimeout(800);
const out=[];
for(const v of ['-5','abc','99999999']){await p.getByLabel('New monthly fee in rupees').fill(v);await p.getByLabel('Starts on (YYYY-MM-DD)').fill('2026-12-17');await p.getByRole('button',{name:'Save new fee'}).click();await p.waitForTimeout(2500);const t=await H.body(p);out.push(v+': '+((t.match(/Enter a fee[^|]*/)||['(none)'])[0])+' | '+(t.match(/Current fee[^|]*\|?[^|]*/)||[''])[0]);}
console.log(out.join('\n'));
await p.getByLabel('New monthly fee in rupees').fill('1200');await p.getByLabel('Starts on (YYYY-MM-DD)').fill('2026-12-17');await p.getByRole('button',{name:'Save new fee'}).click();await p.waitForTimeout(4000);
let t=await H.body(p);const i=t.indexOf('Fee plan versions');console.log('AFTER 1200:',t.slice(i,i+250),'|alerts:',await H.alerts(p));await H.shot(p,'V68-J5-02','fee');
await br.close();
