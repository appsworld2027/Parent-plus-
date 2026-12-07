import {openRia} from './d-safety.mjs';
export default async function(S,log){ const L=S.L,page=S.pages.owner.page,p=S.pages.owner2.page;
 await openRia(S,page); await page.getByLabel('Safety and health note').fill('  Peanut allergy. मूंगफली से एलर्जी. Inhaler in blue bag.  '); await page.getByRole('button',{name:'Save safety note'}).click(); await page.waitForTimeout(4000);
 const fcP=page.waitForEvent('filechooser'); await page.getByRole('button',{name:'Add photo'}).click(); const fc=await fcP; await fc.setFiles('/tmp/claude-0/s/934626150196/scratchpad/photos/valid2.jpg'); await page.waitForTimeout(7000);
 await L.shot(page,'safety-notes-X-002','01-coach-saved');
 await openRia(S,p); const r=await L.texts(p,16000); log('DEV2 SAFETY',JSON.stringify(await p.getByLabel('Safety and health note').inputValue()),'photo btns',JSON.stringify(await p.getByRole('button',{name:/photo/i}).allInnerTexts()));
 await L.shot(p,'core-profile-photos-X-009','01-second-device'); await L.shot(p,'safety-notes-X-010','03-second-device-note');
 await openRia(S,p,'Kiara Test'); const k=await L.texts(p,16000); const c=k.indexOf('Kiara Test · December'); log('DEV2 KIARA CARD',k.slice(c,c+700)); await L.shot(p,'child-card-CP9.2-H','01-kiara-second-device');
 const pp=S.pages.parent.page; await pp.goto(L.BASE+'/parent'); await pp.waitForTimeout(10000); const pt=await pp.content(); log('PARENT sees note?',/Peanut|मूंगफली|Inhaler/.test(pt),'sees photo path?',/parentplus-coach-photos/.test(pt)); await L.shot(pp,'safety-notes-X-002','02-parent-home-no-note');
}
