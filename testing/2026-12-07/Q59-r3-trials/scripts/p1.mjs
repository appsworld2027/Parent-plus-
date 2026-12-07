export default async function({page,L,log}){
  const T=await import('./pl.mjs?v='+Date.now()); await T.toProfile(page); const P='provider-profile-verification-'; log('status '+await T.status(page));
  for(const f of T.F) await page.getByLabel(f,{exact:true}).fill(''); let r=await T.save(page); log('all empty: '+r.errs.length+' errs'); await L.shot(page,P+'X-019','01-empty-profile-errors');
  const run=async(f,v,id,step)=>{ await T.setAll(page,{[f]:v}); const r=await T.save(page); log(`${f}=${JSON.stringify(v).slice(0,30)} -> errs=${r.errs.length?r.errs.join('|').slice(0,45):'none'}`); if(id) await L.shot(page,P+id,step); return r; };
  await run('Phone number','000000001','X-016','01-phone-9'); await run('Phone number','00000000001','X-016','02-phone-11'); await run('Phone number','0000000001',null); await run('Phone number','+910000000001',null); await run('Phone number','00000 00001',null); await run('Phone number','abcdefghij',null); await run('Phone number','',null); await run('Phone number','+91 90000 59051',null); await run('Phone number','90000 59052',null);
  await run('About you','a'.repeat(20),'X-020','01-bio-20'); await run('About you','a'.repeat(19),'X-020','02-bio-19'); await run('About you','',null); await run('About you','I teach clay to small groups of children','X-021','01-bio-valid'); await run('About you','<script>alert(1)</script> padded out to twenty chars',null);
  await run('Years of experience','0','X-024','01-exp-0'); await run('Years of experience','60',null); await run('Years of experience','61','X-024','02-exp-61'); for(const v of ['-1','2.5','ten','']) await run('Years of experience',v,null); await run('Years of experience','5','X-025','01-exp-5');
  await T.setAll(page); r=await T.save(page); log('valid full save: errs='+r.errs.length);
}
