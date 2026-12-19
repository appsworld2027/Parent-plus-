const {sess,tab}=await import('./s.mjs?'+Date.now()); const {openClass,openMedia,pickFile,setConsent,tick,FX}=await import('./cm.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await openClass(page); await openMedia(page);
  const st=async(m)=>log(m+' => '+(await L.lines(page,/saved privately|Choose a|Choose an|could not be confirmed|Confirm everyone|Saved class media|permission recorded|Select students/i)).join(' | ').slice(0,400));
  // 1 Ria (parent-granted) photo
  await tick(page,['Media includes Ria Test','Everyone pictured is selected above']);
  log('ria jpg '+await pickFile(page,'Choose consented class photo',FX+'photo.jpg')); await st('ria');
  await L.shot(page,'core-class-media-X-002','01-ria-photo-saved');
  // 2 Aarav: coach records consent (not connected)
  await tick(page,['Media includes Ria Test','Everyone pictured is selected above'],false);
  await setConsent(page,'Aarav Test'); await st('aarav consent'); await L.shot(page,'core-class-media-X-002','02-aarav-consent-recorded');
  await tick(page,['Media includes Aarav Test','Everyone pictured is selected above']);
  log('aarav webp '+await pickFile(page,'Choose consented class photo',FX+'photo.webp')); await st('aarav');
  // 3 Kiara alone
  await tick(page,['Media includes Aarav Test'],false); await tick(page,['Media includes Kiara Test']);
  const dis=await page.getByRole('button',{name:'Choose consented class photo',exact:true}).isDisabled(); log('kiara photo button disabled='+dis); await st('kiara');
  await L.shot(page,'core-class-media-V4-S-26','01-kiara-blocked');
  // 4 group Ria+Kiara
  await tick(page,['Media includes Ria Test']); const dis2=await page.getByRole('button',{name:'Choose consented class photo',exact:true}).isDisabled(); log('ria+kiara disabled='+dis2);
  await L.shot(page,'core-class-media-X-033','01-group-one-consent-blocked');
  log('list: '+(await L.lines(page,/Saved class media|photo ·|^photo/i)).join('|'));
}
