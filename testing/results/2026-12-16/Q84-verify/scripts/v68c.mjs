import {H,goTab,signin} from './hc.mjs';
const br=await H.launch();const c=await H.ctx(br);const p=await c.newPage();
await signin(p,'qa-q84-coach@example.test');
await goTab(p,'Fees');await p.waitForTimeout(3000);let t=await H.body(p);console.log(t.slice(0,600));
await p.getByText(/Ria/).first().click().catch(()=>console.log('no Ria click'));await p.waitForTimeout(2500);t=await H.body(p);console.log('INV:',t.slice(0,900));
const n=await p.getByRole('button',{name:'View receipt'}).count();console.log('view receipt buttons',n);
for(let i=0;i<n;i++){await p.getByRole('button',{name:'View receipt'}).nth(i).click();await p.waitForTimeout(2000);const r=await H.body(p);const k=r.indexOf('Receipt');console.log('R'+i,r.slice(Math.max(0,k-20),k+500));await H.shot(p,'V68-J5-15','r'+i);await p.keyboard.press('Escape');await p.getByRole('button',{name:/Close|Back/}).first().click({timeout:1500}).catch(()=>{});await p.waitForTimeout(800);}
await br.close();
