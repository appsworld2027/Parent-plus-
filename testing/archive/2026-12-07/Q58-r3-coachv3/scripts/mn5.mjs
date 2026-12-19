import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ const id='coach-v3-menu-toast-SC-014';
  for(const [it,key] of [['Profile and verification','Provider profile'],['Listing','Listing'],['Settings and account','Settings']]){ await H.toToday(page); await H.menuItem(page,it); const t=await H.text(page,2500); log(it+': '+t.replace(/\n/g,' | ').slice(60,330)); log('  buttons: '+JSON.stringify((await H.btns(page)).filter(b=>/sign out|diagnos|password|publish|export|delete/i.test(b)))); await H.shot(page,id,'0-'+it.replace(/ /g,'-')); }
  await H.toToday(page); await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1200); const mt=await H.text(page,6000); log('menu mentions Sign out: '+/Sign out/.test(mt)+' ; Diagnostics: '+/iagnostic/.test(mt)); await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await H.shot(page,id,'9-menu-bottom');
}
