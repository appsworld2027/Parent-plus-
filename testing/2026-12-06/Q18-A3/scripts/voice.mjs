// helpers for voice flows, imported via dynamic import in x.mjs bodies
export function netlog(page){ const log=[]; page.on('response',async r=>{ const u=r.url(); if(/functions\/v1|rpc\/|storage\/v1/.test(u)){ let b=''; try{b=(await r.text()).slice(0,400)}catch{}; log.push({t:new Date().toISOString(),s:r.status(),m:r.request().method(),u:u.replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,''),b}); }}); return log; }
export async function openSpeak(page){
  await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByLabel('Feedback batch').selectOption({label:'Clay Juniors'}); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:'Speak feedback'}).click(); await page.waitForTimeout(1500);
}
