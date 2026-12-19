import {openRia} from './d-safety.mjs';
const P='/tmp/claude-0/s/934626150196/scratchpad/photos/';
export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
  const net=[]; page.on('response',r=>{ if(/storage|photo/i.test(r.url())) net.push(r.status()+' '+r.request().method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,60)); });
  const grab=async()=>{const t=await L.texts(page,14000); const m=t.match(/[^|]*(Choose|photo|Photo|MB)[^|]*/g)||[]; return m.filter(x=>!/Optional · JPEG|Photo and video consent|Photos$|Class photos/.test(x)).join(' / ').slice(0,400)};
  await openRia(S,page, 'Kiara Test');
  async function up(file,tag){
    const fcP=page.waitForEvent('filechooser',{timeout:8000}).catch(()=>null);
    await page.getByRole('button',{name:/Add photo|Replace photo/}).first().click();
    const fc=await fcP; if(!fc){ log(tag,'NO FILECHOOSER'); return; }
    net.length=0; await fc.setFiles(P+file); await page.waitForTimeout(300); log(tag,'T+0.3',await grab()); await page.waitForTimeout(5000);
    log(tag,'T+5',await grab(),'NET',JSON.stringify(net)); await L.shot(page,tag.split('|')[0],tag.split('|')[1]);
  }
  await up('zero.png','core-profile-photos-X-004|01-zero-byte');
  await up('text.jpg','core-profile-photos-X-003|04-text-renamed-jpg');
  await up('five_plus1.png','core-profile-photos-X-004|02-5MB-plus-1');
  await up('five_exact.png','core-profile-photos-X-004|03-5MB-exact');
  await up('valid3.webp','core-profile-photos-X-005|01-webp');
  // offline add
  await page.context().setOffline(true); await up('valid2.jpg','core-profile-photos-X-013|01-offline-replace'); await page.context().setOffline(false); await page.waitForTimeout(1500);
  await up('valid2.jpg','core-profile-photos-X-013|02-retry-online');
  // remove
  net.length=0; page.once('dialog',d=>{log('DIALOG',d.message()); d.accept();});
  await page.getByRole('button',{name:'Remove photo'}).click(); await page.waitForTimeout(1500); log('REMOVE-CONFIRM?',await L.texts(page,14000).then(t=>{const i=t.indexOf('Student photo');return t.slice(i,i+250)}));
  const yes=page.getByRole('button',{name:/^(Remove|Yes|Remove photo)$/}); if(await yes.count()>1) await yes.last().click();
  await page.waitForTimeout(4000); log('AFTER REMOVE',await L.texts(page,14000).then(t=>{const i=t.indexOf('Student photo');return t.slice(i,i+200)}),'NET',JSON.stringify(net)); await L.shot(page,'core-profile-photos-X-002','03-removed');
  log(JSON.stringify(page.__log.failed.slice(-8)));
}
