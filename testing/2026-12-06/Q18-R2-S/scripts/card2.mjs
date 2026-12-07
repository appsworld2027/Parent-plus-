import {start,tab,shot,rec,dump} from './common.mjs'; import {body,signIn,em,load} from './lib.mjs';
const {b,p}=await start();
await tab(p,'Students'); await p.getByText('Ria Test',{exact:true}).first().click(); await p.waitForTimeout(3000);
const r=p.getByText('Reopen to edit'); if(await r.count()){ await r.first().click(); await p.waitForTimeout(1500); }
for(const [k,v] of Object.entries({rank:'She should rank first in class by Friday',other:'Practise openings with Aarav at home'})){ await p.getByLabel('One idea for home (optional)').fill(v); await p.waitForTimeout(1200);
 const t=await body(p); const i=t.indexOf('Ria Test · December'); await p.getByLabel('One idea for home (optional)').scrollIntoViewIfNeeded(); await shot(p,'child-card-SC-011-V2--'+k+'-r2');
 await rec(p,'card2-'+k,{s:t.slice(i,i+900)}); }
dump('card2'); await b.close();
// SC-022 direct edit/delete of an issued invoice through the public client as the owner
const s=load(); const c=await signIn(em('ownerx'));
const inv=await c.from('fee_invoices').select('*').limit(1); console.log('invoice read',inv.error?.message, inv.data && Object.keys(inv.data[0]||{}).join(','));
if(inv.data?.[0]){ const id=inv.data[0].id; const amtKey=Object.keys(inv.data[0]).find(k=>/amount/.test(k));
 const u=await c.from('fee_invoices').update({[amtKey]:1}).eq('id',id).select(); console.log('update',u.error?.message??JSON.stringify(u.data).slice(0,200));
 const d=await c.from('fee_invoices').delete().eq('id',id).select(); console.log('delete',d.error?.message??JSON.stringify(d.data).slice(0,200));
 const after=await c.from('fee_invoices').select(amtKey).eq('id',id).single(); console.log('after',JSON.stringify(after.data)); }
