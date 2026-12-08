import {today} from './h.mjs';
export const F='/tmp/claude-0/s/934626150196/scratchpad/r3/q55files/';
export async function openMedia(page,time='16:00'){
  const cl=page.getByRole('button',{name:'Close class media'}); if(await cl.count()) return;
  const b=page.getByRole('button',{name:'Class photos, videos and consent'}); if(!(await b.count())){ await today(page); await page.getByRole('button',{name:'Open attendance for Clay Juniors at '+time}).click(); await page.waitForTimeout(2500); }
  await page.getByRole('button',{name:'Class photos, videos and consent'}).click(); await page.waitForTimeout(2500); }
export async function consent(page,name,{photos=false,videos=false,sharing=false,guardian='Guardian Test',evidence='Told me at the door today'}={}){
  await page.getByLabel('Student consent record',{exact:true}).selectOption({label:name}); await page.waitForTimeout(500);
  await page.getByLabel('Consenting guardian name',{exact:true}).fill(guardian); await page.getByLabel('Permission evidence or withdrawal note',{exact:true}).fill(evidence);
  const set=async(t,v)=>{ const c=page.getByRole('checkbox',{name:t,exact:true}); if((await c.getAttribute('aria-checked'))!==String(v)) await c.click(); };
  await set('Guardian permits class photos',photos); await set('Guardian permits class videos',videos); await set('Guardian permits sharing class media with parents',sharing);
  await page.getByRole('checkbox',{name:'I confirm this records the guardian’s actual decision',exact:true}).click();
  await page.getByRole('button',{name:'Save guardian permission',exact:true}).click(); await page.waitForTimeout(3000); }
export async function pickSubjects(page,names,all=true){
  for(const n of names){ const c=page.getByRole('checkbox',{name:'Media includes '+n,exact:true}); if((await c.getAttribute('aria-checked'))!=='true') await c.click(); }
  const e=page.getByRole('checkbox',{name:'Everyone pictured is selected above',exact:true}); if(all&&(await e.getAttribute('aria-checked'))!=='true') await e.click(); }
export async function upload(page,kind,file){
  const [fc]=await Promise.all([page.waitForEvent('filechooser',{timeout:15000}),page.getByRole('button',{name:'Choose consented class '+kind,exact:true}).click()]);
  await fc.setFiles(file); await page.waitForTimeout(5000); }
