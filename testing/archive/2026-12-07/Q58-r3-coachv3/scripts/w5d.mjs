import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ const F=n=>page.getByLabel(n,{exact:true}); const create=page.getByRole('button',{name:'Create workshop',exact:true});
  const base={'Workshop title':'Q58 B','Starts on (YYYY-MM-DD)':'2026-12-28','Ends on (YYYY-MM-DD)':'2026-12-29','Capacity':'5','Fee in rupees':'100'};
  for(const [lab,o] of [['capacity 99999999999',{Capacity:'99999999999','Workshop title':'Q58 CapBig'}],['date 2026-13-45',{'Starts on (YYYY-MM-DD)':'2026-13-45','Ends on (YYYY-MM-DD)':'2026-13-46','Workshop title':'Q58 BadDate'}],['title 5000',{'Workshop title':'T'.repeat(5000)}]]){
    await H.toToday(page); await H.menuItem(page,'Workshops'); await page.waitForTimeout(1500); for(const [k,v] of Object.entries({...base,...o})) await F(k).fill(v); await create.click(); await page.waitForTimeout(3000);
    const t=await H.text(page,60000); const i=t.indexOf('Create workshop'); log(lab+': after-button text: '+t.slice(i,i+220).replace(/\n/g,' | ')); await H.shot(page,'coach-w5-tutor-extras-Q7-002','30-'+lab.replace(/[^a-z0-9]+/gi,'-')); }
}
