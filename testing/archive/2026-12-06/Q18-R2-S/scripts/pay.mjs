import {start,menu,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const ins=async()=>p.locator('input,textarea').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.placeholder)+'='+e.value.slice(0,20)));
const area=async(a,n=600)=>{const t=await body(p); const i=t.indexOf(a); return t.slice(i,i+n);};
await tab(p,'Fees'); await p.getByText('Jan',{exact:true}).click(); await p.waitForTimeout(2000); await p.getByText('Ria Test',{exact:true}).first().click(); await p.waitForTimeout(2500);
await p.getByText('Record manual payment').click(); await p.waitForTimeout(2000); console.log(await ins());
const amt=p.getByLabel(/amount/i).first();
for(const pr of ['<script>window.__q45=1</script>','<img src=x onerror="window.__q45=2">',"Robert'); DROP TABLE students;--",'=1+1']){ await amt.fill(pr); const sv=p.getByText(/^(Save payment|Record payment|Save)$/).first(); console.log('btn',await sv.innerText().catch(()=>'none')); await sv.click({timeout:3000}).catch(()=>{}); await p.waitForTimeout(2000);
 await rec(p,'pay-'+pr.slice(0,6),{v:await amt.inputValue().catch(()=>'?'),a:(await area('Record',700))}); }
await shot(p,'core-fees-X-016--refused',true);
dump('pay'); await b.close();
