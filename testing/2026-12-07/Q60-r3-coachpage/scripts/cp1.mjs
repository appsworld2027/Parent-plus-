import fs from 'node:fs'; import {F,BASE,openCP,fill,lines,save} from './cpl.mjs';
const key={'Activity':'activity','About your classes':'about','Age group':'age','Area or city':'area','Price note':'price'};
export default async function({page,L,log}){
  const data=JSON.parse(fs.readFileSync(L.DIR+'scripts/cp_data.json','utf8')); const out=[];
  await openCP(page,L); const base=new Set(await lines(page));
  for(const d of data){
    const v={...BASE,[key[d.field]]:d.value}; await fill(page,v); await save(page);
    const now=await lines(page); const extra=now.filter(x=>!base.has(x)&&!Object.values(v).includes(x)&&x!==v[key[d.field]]);
    const ok=extra.some(x=>/Draft saved|Changes saved/.test(x)); const err=extra.filter(x=>!/Draft saved|Changes saved/.test(x)).join(' / ');
    out.push({id:d.id,cat:d.cat,field:d.field,len:d.value.length,exp:d.exp,saved:ok,err});
    log(`D-${d.id} ${d.cat} ${d.field} len=${d.value.length} exp=${d.exp} saved=${ok} err="${err.slice(0,110)}"`);
    await L.shot(page,'coach-plus-coach-page-D-'+d.id,'result');
    if(ok && (d.cat==='Valid'||d.cat==='Unicode')){ await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L); const got=await page.getByLabel(d.field,{exact:true}).inputValue(); out[out.length-1].reload=got; log('   reload value='+JSON.stringify(got)); await L.shot(page,'coach-plus-coach-page-D-'+d.id,'reload'); }
  }
  fs.writeFileSync(L.DIR+'logs/cp1-results.json',JSON.stringify(out,null,1));
}
