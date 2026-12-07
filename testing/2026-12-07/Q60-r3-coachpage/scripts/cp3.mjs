import fs from 'node:fs'; import {F,BASE,openCP,fill,lines} from './cpl.mjs';
export default async function({page,L,log}){
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L); const base=new Set(await lines(page)); const res=[];
  async function probe(tag,field,value,shotIds){ const v={...BASE,[field]:value}; await fill(page,v); await page.getByRole('button',{name:/^(Save draft|Save changes)$/}).click(); await page.waitForTimeout(1200);
    const sb=page.getByRole('button',{name:/^(Save draft|Save changes)$/}); for(let i=0;i<30&&await sb.isDisabled();i++) await page.waitForTimeout(300); await page.waitForTimeout(400);
    const m=await page.getByTestId('coach-page-message').allInnerTexts(); const ok=!!(m.length&&/saved/i.test(m[0])); const ex=(await lines(page)).filter(x=>!base.has(x)&&!Object.values(v).includes(x)&&!/saved/i.test(x));
    res.push({tag,field,value:value.slice(0,50),saved:ok,err:ex.join(' / ')}); log(`${tag} [${field}] "${value.slice(0,45)}" saved=${ok} err="${ex.join(' / ').slice(0,100)}"`);
    for(const id of shotIds) await L.shot(page,'coach-plus-coach-page-'+id,tag); }
  const fields=['activity','about','age','area','price'];
  // X-050 child names in every field
  for(const f of fields) for(const [k,val] of [['first','Ria'],['full','Li Wei'],['two','Li'],['upper','KIARA'],['sentence','About Aarav and friends']]) await probe('X050-'+f+'-'+k,f,f==='about'?'q60 classes for Ria and friends '+val:val,k==='two'||f==='area'&&k==='first'?['X-050']:[]) ;
  fs.writeFileSync(L.DIR+'logs/cp3a.json',JSON.stringify(res,null,1));
}
