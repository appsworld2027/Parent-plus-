import {openRia} from './d-safety.mjs';
const P='/tmp/claude-0/s/934626150196/scratchpad/photos/';
export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
  const net=[]; page.on('response',r=>{ if(/storage|photo/i.test(r.url())) net.push(r.status()+' '+r.request().method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,90)); });
  const seg=async()=>{const t=await L.texts(page,12000); const i=t.indexOf('Student photo'); return t.slice(i,i+300)};
  await openRia(S,page);
  async function up(file,tag,dbl=false){
    const fcP=page.waitForEvent('filechooser',{timeout:8000}).catch(()=>null);
    if(dbl) await page.getByRole('button',{name:/Add photo|Replace photo|Change photo/}).first().dblclick(); else await page.getByRole('button',{name:/Add photo|Replace photo|Change photo/}).first().click();
    const fc=await fcP; if(!fc){ log(tag,'NO FILECHOOSER', await seg()); return; }
    net.length=0; await fc.setFiles(P+file); await page.waitForTimeout(1200); log(tag,'DURING',await seg()); await page.waitForTimeout(6000);
    log(tag,'AFTER',await seg(),'NET',JSON.stringify(net)); await L.shot(page,tag.split('|')[0],tag.split('|')[1]);
  }
  await up('notimage.png','core-profile-photos-X-003|01-text-file-named-png');
  await up('big.jpg','core-profile-photos-X-003|02-6MB-jpeg');
  await up('anim.gif','core-profile-photos-X-003|03-gif');
  await up('valid.png','core-profile-photos-X-002|01-add-png',true);
  log('BUTTONS',JSON.stringify(await page.getByRole('button').allInnerTexts()));
  log('IMGS',JSON.stringify(await page.locator('img').evaluateAll(is=>is.map(i=>i.src.slice(0,120)))));
  await up('valid2.jpg','core-profile-photos-X-002|02-replace-jpg');
  await openRia(S,page); log('RELOAD',await seg()); log('IMGS',JSON.stringify(await page.locator('img').evaluateAll(is=>is.map(i=>i.src.slice(0,140))))); await L.shot(page,'core-profile-photos-X-009','01-after-reload');
  log(JSON.stringify(page.__log).slice(0,1500));
}
