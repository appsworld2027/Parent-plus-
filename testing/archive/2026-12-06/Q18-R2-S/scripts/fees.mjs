import {start,menu,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const ins=async()=>p.locator('input,textarea').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.placeholder)+'='+e.value.slice(0,20)));
const area=async(a='Fee plan helper',n=500)=>{const t=await body(p); const i=t.indexOf(a); return t.slice(i,i+n);};
await tab(p,'Fees'); await p.getByText('Fee plan',{exact:true}).click(); await p.waitForTimeout(2500);
const P1=`<script>window.__q45=1</script>`, P2=`<img src=x onerror="window.__q45=2">`, P3=`Robert'); DROP TABLE students;--`, P4='=1+1';
for(const pr of [P1,P2,P3,P4,'1500']){ await p.getByLabel('Rupees per month').fill(pr); await p.waitForTimeout(700); await rec(p,'helper-monthly-'+pr.slice(0,8),{v:await p.getByLabel('Rupees per month').inputValue(),a:(await area()).slice(0,300)}); }
await shot(p,'coach-plus-week-fees-unwell-X-006--monthly',true);
await p.getByLabel(/^Sibling discount/).fill(P2+P4); await p.waitForTimeout(700); await rec(p,'helper-sibling',{v:await p.getByLabel(/^Sibling discount/).inputValue(),a:(await area()).slice(0,400)}); await shot(p,'coach-plus-week-fees-unwell-X-018--sibling');
await p.getByLabel(/^Sibling discount/).fill('80'); await p.waitForTimeout(700); await rec(p,'helper-sibling-80',{a:(await area()).slice(0,400)});
await p.getByText('Per class',{exact:true}).click(); await p.waitForTimeout(800); console.log('PERCLASS',await ins());
const cl=p.getByLabel(/Classes this month|classes/i).last(); for(const pr of [P1,P4,'8']) { await cl.fill(pr).catch(e=>console.log('cl',e.message.slice(0,80))); await p.waitForTimeout(600); await rec(p,'helper-perclass-'+pr.slice(0,6),{a:(await area()).slice(0,400)}); }
await shot(p,'coach-plus-week-fees-unwell-X-010--perclass',true);
await p.getByText('Term',{exact:true}).click(); await p.waitForTimeout(800); console.log('TERM',await ins());
const mt=p.getByLabel(/Months in the term|months/i).last(); for(const pr of [P2,P3,'3']) { await mt.fill(pr).catch(e=>console.log('mt',e.message.slice(0,80))); await p.waitForTimeout(600); await rec(p,'helper-term-'+pr.slice(0,6),{a:(await area()).slice(0,400)}); }
await shot(p,'coach-plus-week-fees-unwell-X-014--term',true);
// payment details probes
await p.getByLabel('UPI id').fill(`q45x@okfakebank&am=1&pa=evil@x`); await p.getByLabel('Name families see').fill(`Coach & Co <img src=x onerror="window.__q45=2"> &am=999`);
await p.getByText('Save payment details').click(); await p.waitForTimeout(2500); await rec(p,'upi-probe',{a:await area('Payment details',400)}); await shot(p,'coach-w3-money-SC-004--upi-probe',true);
await p.getByLabel('UPI id').fill(`q45x@okfakebank`); await p.getByText('Save payment details').click(); await p.waitForTimeout(2500); await rec(p,'upi-ok',{a:await area('Payment details',400)});
// new fee probe
await p.getByLabel('New monthly fee in rupees').fill(P1+P4); await p.getByText('Save new fee').click(); await p.waitForTimeout(2500); await rec(p,'newfee-probe',{a:await area('Fee plan versions',400)}); await shot(p,'core-roster-X-010--fee-probe',true);
await p.getByLabel('New monthly fee in rupees').fill('1500'); await p.getByText('Save new fee').click(); await p.waitForTimeout(2500); await rec(p,'newfee-ok',{a:await area('Fee plan versions',400)});
dump('fees'); await b.close();
