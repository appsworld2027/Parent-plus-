// Class media helpers + first exploratory run: consent for Ria only, then upload attempts.
const {sess,tab}=await import('./s.mjs?'+Date.now());
export const FX='/tmp/claude-0/s/934626150196/scratchpad/r3/Q55-fx/';
export async function openClass(page){ await tab(page,'Schedule'); await page.getByRole('button',{name:/^(Open )?[Aa]ttendance for Clay Juniors/}).first().click(); await page.waitForTimeout(2000); }
export async function openMedia(page){ await page.getByRole('button',{name:'Class photos, videos and consent'}).click(); await page.waitForTimeout(2500); }
export async function pickFile(page,btn,file){ const [fc]=await Promise.all([page.waitForEvent('filechooser',{timeout:8000}).catch(()=>null),page.getByRole('button',{name:btn,exact:true}).click()]); if(!fc) return 'no-chooser'; await fc.setFiles(file); await page.waitForTimeout(4500); return 'ok'; }
export async function setConsent(page,child,{photos=true,videos=true,sharing=true,withdraw=false}={}){
  await page.getByLabel('Student consent record',{exact:true}).selectOption({label:child}); await page.waitForTimeout(800);
  await page.getByLabel('Consenting guardian name',{exact:true}).fill('Priya Test');
  await page.getByLabel('Permission evidence or withdrawal note',{exact:true}).fill('Verbal permission given at pickup, fictional');
  const set=async(n,v)=>{ const c=page.getByRole('checkbox',{name:n,exact:true}); if((await c.getAttribute('aria-checked')==='true')!==v) await c.click(); };
  await set('Guardian permits class photos',photos); await set('Guardian permits class videos',videos); await set('Guardian permits sharing class media with parents',sharing);
  await page.getByRole('checkbox',{name:'I confirm this records the guardian’s actual decision',exact:true}).click();
  await page.getByRole('button',{name:withdraw?'Withdraw guardian permission':'Save guardian permission',exact:true}).click(); await page.waitForTimeout(3000);
}
export async function tick(page,names,on=true){ for(const n of names){ const c=page.getByRole('checkbox',{name:n,exact:true}); if((await c.getAttribute('aria-checked')==='true')!==on) await c.click(); } }
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await openClass(page); await openMedia(page);
  log((await L.text(page,3000)).split('\n').slice(6,40).join('|'));
  await setConsent(page,'Ria Test'); log('after consent: '+(await L.lines(page,/permission|recorded|Record/i)).join(' | '));
  await L.shot(page,'cm-explore','01-consent-ria');
  await tick(page,['Media includes Ria Test','Everyone pictured is selected above']);
  log('upload jpg: '+await pickFile(page,'Choose consented class photo',FX+'photo.jpg'));
  log((await L.lines(page,/saved|Media|retry|Choose|could not|\d MB/i)).join(' | '));
  await L.shot(page,'cm-explore','02-after-upload');
}
