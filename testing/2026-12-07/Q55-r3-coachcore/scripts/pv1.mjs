export default async function({getPage,L,log,q}){ const pp=await getPage('parentb'); const kid=q.get('kid')||'Ria Test';
 await pp.getByRole('tab',{name:'Parent Home',exact:true}).click().catch(()=>{}); await pp.getByRole('tab',{name:'Choose child '+kid,exact:true}).click().catch(()=>{});
 await pp.getByRole('button',{name:'Refresh',exact:true}).first().click().catch(()=>{}); await pp.waitForTimeout(3500);
 const t=await L.text(pp,6000); const a=t.indexOf('From coaches'); const b=t.indexOf('This week'); log('PARENT '+kid+': '+t.slice(a,b>a?b:a+1500).replace(/\n+/g,' | ').slice(0,1500)); await L.shot(pp,q.get('shot')||'pv1','parent-home-'+kid.split(' ')[0]); }
