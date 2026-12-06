import {start,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const open=async()=>{ await tab(p,'Students'); await p.getByText('Ria Test',{exact:true}).first().click(); await p.waitForTimeout(3000); };
await open();
const sec=async(a,n=500)=>{const t=await body(p); const i=t.indexOf(a); return t.slice(i,i+n);};
await p.getByLabel('Safety and health note').fill(`PRIVATE-SAFETY-Q45 asthma ${ALL}`); await p.getByText('Save safety note').click(); await p.waitForTimeout(2500);
await shot(p,'safety-notes-X-006--saved',true); await rec(p,'safety-note',{s:await sec('Safety and health note',300)});
await p.getByLabel('Emergency contact').fill(`PRIVATE-CARD-Q45 9000011111 <img src=x onerror="window.__q45=2">`); await p.getByLabel('Who may pick up').fill(`Grandma <script>window.__q45=1</script>`);
await p.getByText('Save safety card').click(); await p.waitForTimeout(2500); await rec(p,'safety-card',{s:await sec('Safety card',300)});
await p.getByLabel('Message',{exact:true}).fill(`Hello from coach ${ALL}`); await p.getByText('Send message',{exact:true}).click(); await p.waitForTimeout(3000);
await shot(p,'coach-w1-families-Q7-005--message-sent',true); await rec(p,'family-message',{s:await sec('Messages with Ria',600)});
// child card checks
const idea=p.getByLabel('One idea for home (optional)');
const tries={rank:'Ria should rank first in the class by Friday',deadline:'Must finish level 2 by next week',other:'Play a game with =1+1 at home',probe:`Read together ${ALL}`.slice(0,140),ok:'Play one chess puzzle together at home'};
for(const [k,v] of Object.entries(tries)){ await idea.fill(v); await p.waitForTimeout(1200); const s=await sec('Ria Test · December',1400); await shot(p,`child-card-SC-011-V2--${k}`,true);
  await rec(p,'card-'+k,{approveDisabled:await p.getByRole('button',{name:'Approve card'}).getAttribute('aria-disabled').catch(()=>'?'),s:s.slice(s.indexOf('One idea'),s.indexOf('One idea')+500)}); }
await p.getByRole('button',{name:'Approve card'}).click({timeout:3000}).catch(e=>console.log('approve fail')); await p.waitForTimeout(3000);
await shot(p,'coach-plus-child-card-X-011--approved',true); await rec(p,'card-approve',{s:await sec('Ria Test · December',1500)});
dump('student'); await b.close();
