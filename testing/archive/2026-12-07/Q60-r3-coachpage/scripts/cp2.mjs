import fs from 'node:fs'; import {F,BASE,openCP,fill,lines} from './cpl.mjs';
const key={'Activity':'activity','About your classes':'about','Age group':'age','Area or city':'area','Price note':'price'};
export default async function({page,L,log,q}){
  const data=JSON.parse(fs.readFileSync(L.DIR+'scripts/cp_data.json','utf8')).slice(+q.get('from')||0,+q.get('to')||99); const out=[];
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L); const base=new Set(await lines(page));
  for(const d of data){
    const v={...BASE,[key[d.field]]:d.value}; await fill(page,v);
    await page.getByTestId('coach-page-message').waitFor({state:'detached',timeout:1}).catch(()=>{});
    await page.getByRole('button',{name:/^(Save draft|Save changes)$/}).click();
    await page.waitForTimeout(1200); const sb=page.getByRole('button',{name:/^(Save draft|Save changes)$/});
    for(let i=0;i<30&&await sb.isDisabled();i++) await page.waitForTimeout(300); await page.waitForTimeout(500);
    const m=await page.getByTestId('coach-page-message').allInnerTexts(); let ok=m.length&&/saved/i.test(m[0]); let err=m.length&&!ok?m[0]:'';
    const ex=(await lines(page)).filter(x=>!base.has(x)&&!Object.values(v).includes(x)&&!/saved/i.test(x)); if(ex.length) err=(err?err+' / ':'')+ex.join(' / ');
    out.push({id:d.id,cat:d.cat,field:d.field,len:d.value.length,exp:d.exp,saved:ok,err});
    log(`D-${d.id} ${d.cat} ${d.field} len=${d.value.length} exp=${d.exp} saved=${ok} err="${err.slice(0,120)}"`);
    await L.shot(page,'coach-plus-coach-page-D-'+d.id,'result');
    await page.waitForTimeout(500);
  }
  fs.writeFileSync(L.DIR+`logs/cp2-${q.get('from')||0}.json`,JSON.stringify(out,null,1));
}
