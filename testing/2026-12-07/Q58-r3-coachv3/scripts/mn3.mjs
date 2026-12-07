import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){
  const F=n=>page.getByLabel(n,{exact:true}); const save=page.getByRole('button',{name:'Save profile',exact:true}); const rq=[]; page.on('response',async r=>{ if(/supabase/.test(r.url())&&r.request().method()!=='GET'&&r.request().method()!=='OPTIONS') rq.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,50)+' '+(await r.text().catch(()=>'')).slice(0,120)); });
  for(const y of ['0','60','5','0']){ await F('Years of experience').fill(y); await save.click(); await page.waitForTimeout(3500); log('years '+y+': '+(await H.text(page,9000)).split('\n').filter(l=>/saved|not saved|Enter/i.test(l)).slice(0,2).join(' | ')); }
  log(rq.join('\n')); await H.shot(page,'coach-v3-menu-toast-Q7-002','05-years-0');
}
