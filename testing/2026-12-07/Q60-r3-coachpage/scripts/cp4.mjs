import fs from 'node:fs'; import {F,BASE,openCP,fill,lines} from './cpl.mjs';
export default async function({page,L,log}){
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L); const base=new Set(await lines(page)); const res=[];
  async function probe(tag,field,value,shotIds){ const v={...BASE,[field]:value}; await fill(page,v); await page.getByRole('button',{name:/^(Save draft|Save changes)$/}).click(); await page.waitForTimeout(1200);
    const sb=page.getByRole('button',{name:/^(Save draft|Save changes)$/}); for(let i=0;i<30&&await sb.isDisabled();i++) await page.waitForTimeout(300); await page.waitForTimeout(400);
    const m=await page.getByTestId('coach-page-message').allInnerTexts(); const ok=!!(m.length&&/saved/i.test(m[0])); const ex=(await lines(page)).filter(x=>!base.has(x)&&!Object.values(v).includes(x)&&!/saved/i.test(x));
    res.push({tag,field,value:value.slice(0,50),saved:ok,err:ex.join(' / ')}); log(`${tag} [${field}] "${value.slice(0,45)}" saved=${ok} err="${ex.join(' / ').slice(0,100)}"`);
    for(const id of shotIds) await L.shot(page,'coach-plus-coach-page-'+id,tag); }
  const fields=['activity','about','age','area','price'];
  const P='coach-plus-coach-page-';
  for(const w of ['street','flat','house','plot','apartments','society','avenue','villa','tower','560001','near my home','Flat 4B, MG Road','House Lane','Sunrise Apartments','Green Park Society','12 MG Road']) await probe('A-'+w.replace(/\W+/g,'_'),'area',w,w==='society'?['X-052']:w==='560001'?['CP-04']:w==='Flat 4B, MG Road'?['CP-04b']:[]);
  await probe('A-ok-city','area','Koramangala, Bengaluru',['X-052']);
  for(const f of ['about','activity','price']) for(const [k,val] of [['phone','Call 98765 43210 now'],['phone-plus','+91 98765 43210'],['email','me at tutor@example.test'],['flat','Classes at flat 4B near the park'],['road','12 MG Road classes'],['link','see https://example.test/page']]) await probe('C-'+f+'-'+k,f,f==='about'?'q60 weekend classes. '+val:val,k==='phone'||k==='email'?['X-053']:[]);
  for(const val of ['Rs 1500 - 2000 per month','2024-2025 term price 1500','Fictional 1,500 per month','Fictional 1500 per month (9 digits 123456789)']) await probe('P-'+val.slice(0,12).replace(/\W+/g,'_'),'price',val,['CP-04c']);
  for(const val of ['nine eight seven six five four three two one zero','call nine eight seven six five four three two one zero']) await probe('S-spelled','about','q60 classes: '+val,['CP-04d']);
  fs.writeFileSync(L.DIR+'logs/cp4a.json',JSON.stringify(res,null,1));
}
