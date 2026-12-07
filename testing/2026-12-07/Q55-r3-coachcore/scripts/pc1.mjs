export default async function({getPage,L,log,q}){ const pp=await getPage('parentb');
 const spec=JSON.parse(q.get('spec')); // {child:[photos,videos,sharing]}
 for(const [kid,[ph,vi,sh]] of Object.entries(spec)){
  await pp.getByRole('tab',{name:'Choose child '+kid,exact:true}).click(); await pp.waitForTimeout(1500);
  await pp.getByRole('tab',{name:'Parent Explore',exact:true}).click(); await pp.waitForTimeout(1500);
  await pp.getByRole('button',{name:/^Media permissions for/}).first().click(); await pp.waitForTimeout(1500);
  const set=async(t,v)=>{ const c=pp.getByRole('checkbox',{name:t,exact:true}); if((await c.getAttribute('aria-checked'))!==String(v)) await c.click(); };
  await set('Allow class photos of my child',ph); await set('Allow class videos of my child',vi); await set('Allow approved class media to be shared with linked parents',sh);
  await pp.getByRole('checkbox',{name:'I am the guardian and confirm these choices',exact:true}).click();
  await pp.getByRole('button',{name:'Save my media choices',exact:true}).click(); await pp.waitForTimeout(3500);
  log(kid+': '+(await L.text(pp,2500)).split('\n').filter(l=>/saved|error|could/i.test(l)).slice(0,3).join(' | ')); await L.shot(pp,'pc1','parent-consent-'+kid.split(' ')[0]);
  const x=pp.getByRole('button',{name:/Close|Dismiss|Cancel|Back/}).first(); await pp.keyboard.press('Escape'); await pp.waitForTimeout(500);
 }}
