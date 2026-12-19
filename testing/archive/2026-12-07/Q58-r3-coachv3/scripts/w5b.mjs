import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){
  const F=n=>page.getByLabel(n,{exact:true}); const create=page.getByRole('button',{name:'Create workshop',exact:true}); const msg=async()=> (await H.text(page,12000)).split('\n').filter(l=>/Enter|Use|must|cannot|Choose|created|could not|Capacity|Give|Reference|amount|full|invalid/i.test(l)&&!/Fee and kit are|Starts on|Ends on|Fee in rupees/.test(l)).slice(0,3).join(' | ');
  const set=async(o)=>{ for(const [k,v] of Object.entries(o)) await F(k).fill(v); };
  const base={'Workshop title':'Q58 B','Starts on (YYYY-MM-DD)':'2026-12-28','Ends on (YYYY-MM-DD)':'2026-12-29','Capacity':'5','Fee in rupees':'100','Kit fee in rupees (optional)':''}; const id='coach-w5-tutor-extras-Q7-002'; let n=0;
  const t=async(label,o)=>{ await set({...base,...o}); await create.click(); await page.waitForTimeout(2500); const m=await msg(); log(label+': '+m); n++; await H.shot(page,id,String(n).padStart(2,'0')+'-'+label.replace(/[^a-z0-9]+/gi,'-').slice(0,30)); };
  await t('title 1 char',{}); await t('capacity 1',{'Workshop title':'Q58 Cap1','Capacity':'1'}); await t('capacity 0',{'Workshop title':'Q58 Cap0','Capacity':'0'}); await t('capacity 99999999999',{'Workshop title':'Q58 CapBig','Capacity':'99999999999'});
  await t('fee 0',{'Workshop title':'Q58 Fee0','Fee in rupees':'0'}); await t('fee -5',{'Workshop title':'Q58 FeeNeg','Fee in rupees':'-5'}); await t('fee 1.234',{'Workshop title':'Q58 FeeDec','Fee in rupees':'1.234'});
  await t('date 2026-13-45',{'Workshop title':'Q58 BadDate','Starts on (YYYY-MM-DD)':'2026-13-45','Ends on (YYYY-MM-DD)':'2026-13-46'}); await t('title 5000',{'Workshop title':'T'.repeat(5000)});
  const ti=await F('Workshop title').inputValue(); log('title field len after 5000: '+ti.length);
  const t2=await H.text(page,30000); log('list: '+t2.split('\n').filter(l=>/·.*enrolled/.test(l)).slice(0,12).join(' || '));
}
